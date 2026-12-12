"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb, mutate, resetDb, uid } from "@/lib/db";
import { SESSION_COOKIE, getSessionUser } from "@/lib/session";
import * as game from "@/lib/game";
import { generateCampaign, communityInsights } from "@/lib/ai";
import type { CampaignPlan } from "@/lib/ai/schemas";

export type Result<T = game.ActionResult> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(fn: () => T | Promise<T>): Promise<Result<T>> {
  try {
    const data = await fn();
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (e) {
    if (e instanceof game.GameError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

async function fanId() {
  const u = await getSessionUser();
  if (!u || u.role !== "fan") throw new game.GameError("Sign in as a fan first.");
  return u.id;
}

async function artistUser() {
  const u = await getSessionUser();
  if (!u || u.role !== "artist" || !u.artistId) throw new game.GameError("Sign in as an artist first.");
  return u;
}

// ---------- Session ----------

export async function signIn(userId: string, to?: string) {
  const user = getDb().users.find((u) => u.id === userId);
  if (!user) throw new Error("Unknown user");
  (await cookies()).set(SESSION_COOKIE, userId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  redirect(to ?? (user.role === "artist" ? "/dashboard" : "/home"));
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}

export async function resetDemo() {
  resetDb();
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- Fan actions ----------

export async function completeQuestAction(questId: string, payload: { answerIndex?: number; text?: string }) {
  return run(async () => game.completeQuest(await fanId(), questId, payload));
}
export async function contributeAction(challengeId: string, amount: number) {
  return run(async () => game.contribute(await fanId(), challengeId, amount));
}
export async function redeemAction(rewardId: string) {
  return run(async () => game.redeem(await fanId(), rewardId));
}
export async function voteAction(pollId: string, optionIndex: number) {
  return run(async () => game.vote(await fanId(), pollId, optionIndex));
}
export async function submitIdeaAction(input: { artistId: string; campaignId?: string; kind: string; title: string; body: string }) {
  return run(async () => game.submitIdea(await fanId(), input));
}
export async function followAction(artistId: string) {
  return run(async () => game.toggleFollow(await fanId(), artistId));
}
export async function likeAction(postId: string) {
  return run(async () => {
    const u = await getSessionUser();
    if (!u) throw new game.GameError("Sign in first.");
    game.toggleLike(u.id, postId);
    return true;
  });
}
export async function commentAction(postId: string, body: string) {
  return run(async () => {
    const u = await getSessionUser();
    if (!u) throw new game.GameError("Sign in first.");
    game.addComment(u.id, postId, body);
    return true;
  });
}

// ---------- Artist actions ----------

export async function generateCampaignAction(prompt: string) {
  return run(async () => {
    const u = await artistUser();
    if (prompt.trim().length < 15) throw new game.GameError("Describe your goal in a sentence or two.");
    const artist = getDb().artists.find((a) => a.id === u.artistId)!;
    const result = await generateCampaign(prompt.trim().slice(0, 2000), artist);
    const id = uid("c");
    mutate((db) => {
      const now = new Date();
      db.campaigns.unshift({
        id, artistId: artist.id, title: result.data.title, description: result.data.description, prompt,
        status: "draft", durationDays: result.data.durationDays, startsAt: now.toISOString(),
        endsAt: new Date(now.getTime() + result.data.durationDays * 86_400_000).toISOString(),
        milestones: result.data.milestones, suggestedRewards: result.data.suggestedRewards,
        source: result.source, model: result.model, plan: result.data, createdAt: now.toISOString(),
      });
    });
    return { id, ...result };
  });
}

/** Artist edits are applied to the draft before publishing (artist keeps control). */
export async function publishCampaignAction(campaignId: string, edited: CampaignPlan, enabledQuests: boolean[]) {
  return run(async () => {
    const u = await artistUser();
    return mutate((db) => {
      const c = db.campaigns.find((x) => x.id === campaignId);
      if (!c || c.artistId !== u.artistId) throw new game.GameError("Campaign not found.");
      if (c.status === "published") throw new game.GameError("Already published.");
      const plan = edited ?? c.plan!;
      c.title = plan.title;
      c.description = plan.description;
      c.plan = plan;
      c.status = "published";
      c.startsAt = new Date().toISOString();
      c.endsAt = new Date(Date.now() + plan.durationDays * 86_400_000).toISOString();

      plan.quests.forEach((q, i) => {
        if (enabledQuests[i] === false) return;
        db.quests.unshift({
          id: uid("q"), artistId: c.artistId, campaignId: c.id, title: q.title, description: q.description,
          kind: q.kind, cadence: q.cadence, segment: q.segment, xp: q.xp, coins: q.coins,
          question: q.question ?? undefined, options: q.options ?? undefined, answerIndex: q.answerIndex ?? undefined, active: true,
        });
      });
      db.challenges.push({
        id: uid("ch"), artistId: c.artistId, campaignId: c.id, title: plan.communityUnlock.title,
        description: `${plan.creativeChallenge.title}: ${plan.creativeChallenge.description}`, goal: plan.communityUnlock.goal,
        rewardTitle: plan.communityUnlock.rewardTitle, rewardPreview: plan.communityUnlock.rewardPreview, endsAt: c.endsAt,
      });
      plan.suggestedRewards.forEach((r) => {
        db.rewards.push({ id: uid("r"), artistId: c.artistId, name: r.name, description: r.description, cost: r.cost, stock: 100, minLevel: r.cost > 800 ? 3 : 1, category: "digital" });
      });
      db.posts.unshift({ id: uid("p"), artistId: c.artistId, kind: "campaign", body: `🚀 ${plan.title}\n\n${plan.announcement}`, likes: [], createdAt: new Date().toISOString() });
      return { id: c.id };
    });
  });
}

export async function reviewSubmissionAction(submissionId: string, status: "featured" | "accepted" | "declined") {
  return run(async () => {
    const u = await artistUser();
    game.reviewSubmission(u.id, submissionId, status);
    return true;
  });
}

export async function generateInsightsAction() {
  return run(async () => {
    const u = await artistUser();
    const db = getDb();
    const artist = db.artists.find((a) => a.id === u.artistId)!;
    const postIds = new Set(db.posts.filter((p) => p.artistId === artist.id).map((p) => p.id));
    const comments = db.comments.filter((c) => postIds.has(c.postId)).map((c) => c.body).slice(-80);
    const submissions = db.submissions.filter((s) => s.artistId === artist.id).slice(0, 60).map((s) => ({ id: s.id, title: s.title, body: s.body }));
    const result = await communityInsights({ artistName: artist.name, comments, submissions });
    mutate((d) => {
      d.insights = d.insights.filter((i) => i.artistId !== artist.id);
      d.insights.push({ artistId: artist.id, source: result.source, model: result.model, generatedAt: new Date().toISOString(), data: result.data });
    });
    return result;
  });
}

export async function createPostAction(body: string, kind: "announcement" | "exclusive") {
  return run(async () => {
    const u = await artistUser();
    if (body.trim().length < 3) throw new game.GameError("Write something first.");
    mutate((db) => {
      db.posts.unshift({ id: uid("p"), artistId: u.artistId!, body: body.trim(), kind, exclusiveMinLevel: kind === "exclusive" ? 3 : undefined, likes: [], createdAt: new Date().toISOString() });
    });
    return true;
  });
}

export async function createPollAction(question: string, options: string[]) {
  return run(async () => {
    const u = await artistUser();
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (question.trim().length < 5 || opts.length < 2) throw new game.GameError("A poll needs a question and at least 2 options.");
    mutate((db) => {
      db.polls.unshift({ id: uid("pl"), artistId: u.artistId!, question: question.trim(), options: opts.slice(0, 5), closesAt: new Date(Date.now() + 7 * 86_400_000).toISOString() });
    });
    return true;
  });
}

export async function createRewardAction(input: { name: string; description: string; cost: number; stock: number; minLevel: number; category: string }) {
  return run(async () => {
    const u = await artistUser();
    if (input.name.trim().length < 3 || input.cost < 1) throw new game.GameError("Name and cost are required.");
    const cats = ["digital", "early-access", "merch", "tickets", "meet", "backstage"] as const;
    mutate((db) => {
      db.rewards.push({
        id: uid("r"), artistId: u.artistId!, name: input.name.trim(), description: input.description.trim(),
        cost: Math.round(input.cost), stock: Math.max(1, Math.round(input.stock)), minLevel: Math.min(5, Math.max(1, Math.round(input.minLevel))),
        category: (cats as readonly string[]).includes(input.category) ? (input.category as (typeof cats)[number]) : "digital",
      });
    });
    return true;
  });
}
