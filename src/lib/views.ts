import "server-only";
import { getDb } from "./db";
import { challengeProgress, questsForFan, fanStats } from "./game";
import type { QuestView, UnlockView, PostView } from "@/components/fan";
import { timeAgo } from "@/components/ui";

// Serializable view-models for client components. Never include quiz answers.

export function questViews(userId: string, artistId?: string): QuestView[] {
  const db = getDb();
  return questsForFan(userId, artistId).map((q) => ({
    id: q.id, title: q.title, description: q.description, kind: q.kind, cadence: q.cadence, segment: q.segment,
    xp: q.xp, coins: q.coins, question: q.question, options: q.options, done: q.done, forYou: q.forYou,
    campaignTitle: q.campaignId ? db.campaigns.find((c) => c.id === q.campaignId)?.title : undefined,
    artistName: q.artist.name,
  }));
}

export function unlockView(challengeId: string, userId?: string): UnlockView {
  const db = getDb();
  const p = challengeProgress(challengeId, userId);
  const artist = db.artists.find((a) => a.id === p.challenge.artistId)!;
  return {
    id: p.challenge.id, title: p.challenge.title, description: p.challenge.description, goal: p.challenge.goal,
    total: p.total, remaining: p.remaining, pct: p.pct, contributors: p.contributors, mine: p.mine, unlocked: p.unlocked,
    rewardTitle: p.challenge.rewardTitle, rewardPreview: p.challenge.rewardPreview, endsAt: p.challenge.endsAt,
    daysLeft: Math.max(0, Math.ceil((new Date(p.challenge.endsAt).getTime() - Date.now()) / 86_400_000)),
    artistName: artist.name,
    top: p.top.map((t) => ({ name: t.user.name, hue: t.user.avatarHue, amount: t.amount })),
  };
}

export function unlockViews(userId: string | undefined, artistIds: string[]) {
  const db = getDb();
  return db.challenges
    .filter((c) => artistIds.includes(c.artistId))
    .map((c) => unlockView(c.id, userId))
    .sort((a, b) => Number(a.unlocked) - Number(b.unlocked) || b.pct - a.pct);
}

export function postViews(userId: string, artistIds: string[], limit = 20): PostView[] {
  const db = getDb();
  const level = fanStats(userId).level.level;
  return db.posts
    .filter((p) => artistIds.includes(p.artistId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map((p) => {
      const artist = db.artists.find((a) => a.id === p.artistId)!;
      return {
        id: p.id, artistName: artist.name, artistHue: artist.hue, kind: p.kind,
        locked: p.kind === "exclusive" && level < (p.exclusiveMinLevel ?? 0),
        body: p.kind === "exclusive" && level < (p.exclusiveMinLevel ?? 0) ? "" : p.body,
        likes: p.likes.length, liked: p.likes.includes(userId), ago: timeAgo(p.createdAt),
        comments: db.comments.filter((c) => c.postId === p.id).map((c) => {
          const u = db.users.find((x) => x.id === c.userId)!;
          return { id: c.id, name: u.name, hue: u.avatarHue, body: c.body };
        }),
      };
    });
}

export function pollViews(userId: string, artistIds: string[]) {
  const db = getDb();
  return db.polls
    .filter((p) => artistIds.includes(p.artistId))
    .map((p) => {
      const votes = db.votes.filter((v) => v.pollId === p.id);
      return {
        id: p.id, question: p.question, options: p.options,
        counts: p.options.map((_, i) => votes.filter((v) => v.optionIndex === i).length),
        myVote: votes.find((v) => v.userId === userId)?.optionIndex ?? null,
        artistName: db.artists.find((a) => a.id === p.artistId)!.name,
      };
    });
}

export function followedArtistIds(userId: string) {
  return getDb().memberships.filter((m) => m.userId === userId).map((m) => m.artistId);
}
