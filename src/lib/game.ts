import "server-only";
import { getDb, mutate, uid } from "./db";
import type { DB, Quest, Segment } from "./types";

// ---------- Levels ----------

export const LEVELS = [
  { level: 1, name: "Listener", minXp: 0 },
  { level: 2, name: "Supporter", minXp: 250 },
  { level: 3, name: "True Fan", minXp: 750 },
  { level: 4, name: "Superfan", minXp: 1750 },
  { level: 5, name: "Legend", minXp: 4000 },
] as const;

export function levelFor(xp: number) {
  let current: (typeof LEVELS)[number] = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.minXp) current = l;
  const next = LEVELS.find((l) => l.minXp > xp);
  const progress = next ? (xp - current.minXp) / (next.minXp - current.minXp) : 1;
  return { ...current, next: next ?? null, progress, toNext: next ? next.minXp - xp : 0 };
}

export class GameError extends Error {}

// ---------- Queries ----------

export function xpOf(userId: string, artistId?: string, db: DB = getDb()) {
  return db.xpTransactions
    .filter((t) => t.userId === userId && (!artistId || t.artistId === artistId))
    .reduce((s, t) => s + t.amount, 0);
}

export function coinsOf(userId: string, db: DB = getDb()) {
  return db.coinTransactions.filter((t) => t.userId === userId).reduce((s, t) => s + t.amount, 0);
}

export function fanStats(userId: string, db: DB = getDb()) {
  const xp = xpOf(userId, undefined, db);
  return {
    xp,
    coins: coinsOf(userId, db),
    level: levelFor(xp),
    profile: db.fanProfiles.find((p) => p.userId === userId),
    achievements: db.userAchievements
      .filter((a) => a.userId === userId)
      .map((ua) => ({ ...db.achievements.find((a) => a.id === ua.achievementId)!, earnedAt: ua.createdAt })),
  };
}

export function periodKey(cadence: Quest["cadence"], d = new Date()) {
  if (cadence === "campaign") return "campaign";
  const day = d.toISOString().slice(0, 10);
  if (cadence === "daily") return day;
  // ISO-ish week key
  const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - start.getTime()) / 86_400_000 + start.getUTCDay() + 1) / 7);
  return `${d.getUTCFullYear()}-W${week}`;
}

export function isQuestDone(userId: string, quest: Quest, db: DB = getDb()) {
  const key = periodKey(quest.cadence);
  return db.questCompletions.some((c) => c.userId === userId && c.questId === quest.id && c.periodKey === key);
}

/** Quests visible to a fan for an artist, personalised by segment. */
export function questsForFan(userId: string, artistId?: string, db: DB = getDb()) {
  const profile = db.fanProfiles.find((p) => p.userId === userId);
  const followed = new Set(db.memberships.filter((m) => m.userId === userId).map((m) => m.artistId));
  const segment = profile?.segment;
  return db.quests
    .filter((q) => q.active && (artistId ? q.artistId === artistId : followed.has(q.artistId)))
    .filter((q) => {
      const c = q.campaignId ? db.campaigns.find((x) => x.id === q.campaignId) : null;
      return !c || c.status === "published";
    })
    .map((q) => ({
      ...q,
      answerIndex: undefined, // never leak answers to the client
      done: isQuestDone(userId, q, db),
      forYou: q.segment !== "all" && q.segment === segment,
      artist: db.artists.find((a) => a.id === q.artistId)!,
    }))
    .filter((q) => q.segment === "all" || q.segment === segment || q.forYou)
    .sort((a, b) => Number(a.done) - Number(b.done) || Number(b.forYou) - Number(a.forYou) || (b.campaignId ? 1 : 0) - (a.campaignId ? 1 : 0));
}

export function challengeProgress(challengeId: string, userId?: string, db: DB = getDb()) {
  const ch = db.challenges.find((c) => c.id === challengeId)!;
  const contribs = db.contributions.filter((c) => c.challengeId === challengeId);
  const total = contribs.reduce((s, c) => s + c.amount, 0);
  const contributors = new Set(contribs.map((c) => c.userId)).size;
  const mine = userId ? contribs.filter((c) => c.userId === userId).reduce((s, c) => s + c.amount, 0) : 0;
  const top = Object.entries(
    contribs.reduce<Record<string, number>>((acc, c) => ((acc[c.userId] = (acc[c.userId] ?? 0) + c.amount), acc), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([uid, amount]) => ({ user: db.users.find((u) => u.id === uid)!, amount }));
  return {
    challenge: ch,
    total: Math.min(total, ch.goal),
    rawTotal: total,
    remaining: Math.max(0, ch.goal - total),
    pct: Math.min(100, (total / ch.goal) * 100),
    contributors,
    mine,
    unlocked: total >= ch.goal,
    top,
  };
}

export function leaderboard(artistId: string, db: DB = getDb()) {
  const members = db.memberships.filter((m) => m.artistId === artistId).map((m) => m.userId);
  return members
    .map((id) => {
      const user = db.users.find((u) => u.id === id)!;
      const xp = xpOf(id, artistId, db);
      return { user, xp, level: levelFor(xpOf(id, undefined, db)), segment: db.fanProfiles.find((p) => p.userId === id)?.segment };
    })
    .sort((a, b) => b.xp - a.xp);
}

// ---------- Mutations (all validated server-side) ----------

function grant(db: DB, userId: string, artistId: string | undefined, xp: number, coins: number, reason: string, refType: string, refId: string) {
  const createdAt = new Date().toISOString();
  if (xp) db.xpTransactions.push({ id: uid("xp"), userId, artistId, amount: xp, reason, refType, refId, createdAt });
  if (coins) db.coinTransactions.push({ id: uid("fc"), userId, artistId, amount: coins, reason, refType, refId, createdAt });
}

function award(db: DB, userId: string, achievementId: string) {
  if (db.userAchievements.some((a) => a.userId === userId && a.achievementId === achievementId)) return null;
  db.userAchievements.push({ userId, achievementId, createdAt: new Date().toISOString() });
  return db.achievements.find((a) => a.id === achievementId)!;
}

function activeChallenge(db: DB, artistId: string) {
  return db.challenges
    .filter((c) => c.artistId === artistId && !c.unlockedAt && new Date(c.endsAt).getTime() > Date.now())
    .sort((a, b) => {
      const pa = challengeProgress(a.id, undefined, db).pct;
      const pb = challengeProgress(b.id, undefined, db).pct;
      return pb - pa;
    })[0];
}

function checkUnlock(db: DB, challengeId: string) {
  const p = challengeProgress(challengeId, undefined, db);
  if (p.unlocked && !p.challenge.unlockedAt) {
    p.challenge.unlockedAt = new Date().toISOString();
    db.posts.unshift({
      id: uid("p"), artistId: p.challenge.artistId, kind: "exclusive",
      body: `🔓 COMMUNITY UNLOCKED: ${p.challenge.rewardTitle}. ${p.contributors} of you made this happen. Thank you!`,
      likes: [], createdAt: new Date().toISOString(),
    });
    return true;
  }
  return false;
}

export interface ActionResult {
  ok: true;
  message: string;
  xp?: number;
  coins?: number;
  levelUp?: string | null;
  achievements?: string[];
  unlocked?: boolean;
  contributedToChallenge?: { title: string; amount: number };
  code?: string;
}

function ensureFan(db: DB, userId: string) {
  const u = db.users.find((x) => x.id === userId);
  if (!u || u.role !== "fan") throw new GameError("Only fans can do that.");
  return u;
}

export function completeQuest(userId: string, questId: string, payload: { answerIndex?: number; text?: string }): ActionResult {
  return mutate((db) => {
    ensureFan(db, userId);
    const quest = db.quests.find((q) => q.id === questId && q.active);
    if (!quest) throw new GameError("Quest not found.");
    if (quest.campaignId && db.campaigns.find((c) => c.id === quest.campaignId)?.status !== "published")
      throw new GameError("This campaign is not live.");
    if (!db.memberships.some((m) => m.userId === userId && m.artistId === quest.artistId))
      throw new GameError("Join this artist's community first.");
    const profile = db.fanProfiles.find((p) => p.userId === userId);
    if (quest.segment !== "all" && quest.segment !== profile?.segment) throw new GameError("This quest isn't assigned to you.");
    if (isQuestDone(userId, quest, db)) throw new GameError("You've already completed this quest.");

    if (quest.kind === "quiz") {
      if (payload.answerIndex === undefined) throw new GameError("Pick an answer.");
      if (payload.answerIndex !== quest.answerIndex) throw new GameError("Not quite! Try again.");
    }
    if ((quest.kind === "create" || quest.kind === "social") && (!payload.text || payload.text.trim().length < 10))
      throw new GameError("Tell us a bit more (at least 10 characters).");

    const before = levelFor(xpOf(userId, undefined, db));
    db.questCompletions.push({ id: uid("qc"), questId, userId, periodKey: periodKey(quest.cadence), createdAt: new Date().toISOString() });
    grant(db, userId, quest.artistId, quest.xp, quest.coins, `Quest: ${quest.title}`, "quest", quest.id);

    if (quest.kind === "create" && payload.text) {
      db.submissions.unshift({
        id: uid("s"), artistId: quest.artistId, campaignId: quest.campaignId, userId,
        kind: "promo-concept", title: quest.title, body: payload.text.trim(), imageHue: Math.floor(Math.random() * 360),
        status: "pending", createdAt: new Date().toISOString(),
      });
    }

    // Quest XP also powers the artist's community unlock.
    let contributed: ActionResult["contributedToChallenge"];
    let unlocked = false;
    const ch = activeChallenge(db, quest.artistId);
    if (ch) {
      db.contributions.push({ id: uid("ct"), challengeId: ch.id, userId, amount: quest.xp, source: "quest", createdAt: new Date().toISOString() });
      contributed = { title: ch.title, amount: quest.xp };
      unlocked = checkUnlock(db, ch.id);
    }

    const after = levelFor(xpOf(userId, undefined, db));
    const achievements = [award(db, userId, "ach_first_quest"), after.level >= 3 ? award(db, userId, "ach_truefan") : null]
      .filter(Boolean)
      .map((a) => a!.name);

    return {
      ok: true, message: `Quest complete: ${quest.title}`, xp: quest.xp, coins: quest.coins,
      levelUp: after.level > before.level ? after.name : null, achievements, contributedToChallenge: contributed, unlocked,
    };
  });
}

export function contribute(userId: string, challengeId: string, amount: number): ActionResult {
  return mutate((db) => {
    ensureFan(db, userId);
    const ch = db.challenges.find((c) => c.id === challengeId);
    if (!ch) throw new GameError("Challenge not found.");
    if (!Number.isInteger(amount) || amount <= 0 || amount > 5000) throw new GameError("Invalid amount.");
    if (!db.memberships.some((m) => m.userId === userId && m.artistId === ch.artistId)) throw new GameError("Join this community first.");
    if (ch.unlockedAt) throw new GameError("Already unlocked. 🎉");
    if (coinsOf(userId, db) < amount) throw new GameError("Not enough FanCoins.");

    db.coinTransactions.push({ id: uid("fc"), userId, artistId: ch.artistId, amount: -amount, reason: `Contribution: ${ch.title}`, refType: "contribution", refId: ch.id, createdAt: new Date().toISOString() });
    db.contributions.push({ id: uid("ct"), challengeId, userId, amount, source: "coins", createdAt: new Date().toISOString() });
    // Contributing is rewarded with XP (permanent progression), 1 XP per 5 coins.
    const bonusXp = Math.max(5, Math.round(amount / 5));
    grant(db, userId, ch.artistId, bonusXp, 0, `Community contribution bonus`, "contribution", ch.id);
    const unlocked = checkUnlock(db, challengeId);
    const ach = award(db, userId, "ach_unlocker");
    return { ok: true, message: `You added ${amount} points to "${ch.title}"`, xp: bonusXp, coins: -amount, unlocked, achievements: ach ? [ach.name] : [] };
  });
}

export function redeem(userId: string, rewardId: string): ActionResult {
  return mutate((db) => {
    ensureFan(db, userId);
    const r = db.rewards.find((x) => x.id === rewardId);
    if (!r) throw new GameError("Reward not found.");
    if (db.redemptions.some((x) => x.rewardId === rewardId && x.userId === userId)) throw new GameError("You've already claimed this reward.");
    const claimed = db.redemptions.filter((x) => x.rewardId === rewardId).length;
    if (claimed >= r.stock) throw new GameError("Sold out.");
    if (levelFor(xpOf(userId, undefined, db)).level < r.minLevel) throw new GameError(`Requires level ${r.minLevel} (${LEVELS[r.minLevel - 1].name}).`);
    if (coinsOf(userId, db) < r.cost) throw new GameError("Not enough FanCoins.");
    const code = `FS-${r.id.slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    db.redemptions.push({ id: uid("rd"), rewardId, userId, code, createdAt: new Date().toISOString() });
    db.coinTransactions.push({ id: uid("fc"), userId, artistId: r.artistId, amount: -r.cost, reason: `Redeemed: ${r.name}`, refType: "redemption", refId: r.id, createdAt: new Date().toISOString() });
    const ach = award(db, userId, "ach_collector");
    return { ok: true, message: `Redeemed ${r.name}`, coins: -r.cost, code, achievements: ach ? [ach.name] : [] };
  });
}

export function vote(userId: string, pollId: string, optionIndex: number): ActionResult {
  return mutate((db) => {
    ensureFan(db, userId);
    const poll = db.polls.find((p) => p.id === pollId);
    if (!poll) throw new GameError("Poll not found.");
    if (optionIndex < 0 || optionIndex >= poll.options.length) throw new GameError("Invalid option.");
    if (db.votes.some((v) => v.pollId === pollId && v.userId === userId)) throw new GameError("You already voted.");
    db.votes.push({ id: uid("v"), pollId, userId, optionIndex });
    grant(db, userId, poll.artistId, 15, 5, "Voted in a poll", "vote", pollId);
    const ach = award(db, userId, "ach_voter");
    return { ok: true, message: "Vote counted!", xp: 15, coins: 5, achievements: ach ? [ach.name] : [] };
  });
}

export function submitIdea(userId: string, input: { artistId: string; campaignId?: string; kind: string; title: string; body: string }): ActionResult {
  return mutate((db) => {
    ensureFan(db, userId);
    if (!db.memberships.some((m) => m.userId === userId && m.artistId === input.artistId)) throw new GameError("Join this community first.");
    const title = input.title.trim();
    const body = input.body.trim();
    if (title.length < 3 || body.length < 15) throw new GameError("Give your idea a title and at least 15 characters of detail.");
    const kinds = ["music-video-idea", "promo-concept", "artwork", "lyric"] as const;
    const kind = (kinds as readonly string[]).includes(input.kind) ? (input.kind as (typeof kinds)[number]) : "music-video-idea";
    const s = { id: uid("s"), artistId: input.artistId, campaignId: input.campaignId, userId, kind, title, body, imageHue: Math.floor(Math.random() * 360), status: "pending" as const, createdAt: new Date().toISOString() };
    db.submissions.unshift(s);
    // One reward per user per day for submissions, to prevent farming.
    const today = new Date().toISOString().slice(0, 10);
    const rewardedToday = db.xpTransactions.some((t) => t.userId === userId && t.refType === "submission" && t.createdAt.startsWith(today) && t.artistId === input.artistId);
    if (!rewardedToday) grant(db, userId, input.artistId, 75, 30, "Creative submission", "submission", s.id);
    const ach = award(db, userId, "ach_creator");
    return { ok: true, message: "Idea sent to the artist!", xp: rewardedToday ? 0 : 75, coins: rewardedToday ? 0 : 30, achievements: ach ? [ach.name] : [] };
  });
}

export function toggleFollow(userId: string, artistId: string) {
  return mutate((db) => {
    ensureFan(db, userId);
    const i = db.memberships.findIndex((m) => m.userId === userId && m.artistId === artistId);
    if (i >= 0) {
      db.memberships.splice(i, 1);
      return { following: false };
    }
    db.memberships.push({ userId, artistId, joinedAt: new Date().toISOString() });
    return { following: true };
  });
}

export function toggleLike(userId: string, postId: string) {
  return mutate((db) => {
    const p = db.posts.find((x) => x.id === postId);
    if (!p) throw new GameError("Post not found.");
    const i = p.likes.indexOf(userId);
    if (i >= 0) p.likes.splice(i, 1);
    else p.likes.push(userId);
  });
}

export function addComment(userId: string, postId: string, body: string) {
  return mutate((db) => {
    if (!db.posts.some((p) => p.id === postId)) throw new GameError("Post not found.");
    if (body.trim().length < 2) throw new GameError("Comment is empty.");
    db.comments.push({ id: uid("cm"), postId, userId, body: body.trim().slice(0, 500), createdAt: new Date().toISOString() });
  });
}

export function reviewSubmission(artistUserId: string, submissionId: string, status: "featured" | "accepted" | "declined") {
  return mutate((db) => {
    const artistUser = db.users.find((u) => u.id === artistUserId);
    const s = db.submissions.find((x) => x.id === submissionId);
    if (!s || artistUser?.artistId !== s.artistId) throw new GameError("Not allowed.");
    const prev = s.status;
    s.status = status;
    if (status === "featured" && prev !== "featured") {
      const already = db.xpTransactions.some((t) => t.refType === "featured" && t.refId === s.id);
      if (!already) grant(db, s.userId, s.artistId, 150, 100, "Your idea was featured!", "featured", s.id);
      award(db, s.userId, "ach_featured");
    }
  });
}

export function segmentLabel(s: Segment) {
  return { all: "Everyone", music: "Music enthusiasts", creative: "Creative fans", new: "New fans", loyal: "Loyal fans" }[s];
}

/** Current time; kept in one place so server components stay lint-pure. */
export function nowMs() {
  return Date.now();
}
