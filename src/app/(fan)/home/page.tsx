import Link from "next/link";
import { Flame, ArrowRight } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireFan } from "@/lib/session";
import { fanStats } from "@/lib/game";
import { followedArtistIds, pollViews, postViews, questViews, unlockViews } from "@/lib/views";
import { ArtistArt, Card, Progress, SectionTitle } from "@/components/ui";
import { PollCard, PostCard, QuestCard, UnlockCard } from "@/components/fan";

export default async function FanHome() {
  const user = await requireFan();
  const db = getDb();
  const s = fanStats(user.id);
  const followed = followedArtistIds(user.id);
  const quests = questViews(user.id).filter((q) => !q.done).slice(0, 3);
  const unlock = unlockViews(user.id, followed).find((u) => !u.unlocked);
  const posts = postViews(user.id, followed, 8);
  const polls = pollViews(user.id, followed).filter((p) => p.myVote === null).slice(0, 1);
  const artists = db.artists.filter((a) => followed.includes(a.id));

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-primary/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm text-muted">Welcome back,</div>
            <h1 className="font-display text-3xl font-bold">{user.name.split(" ")[0]} 👋</h1>
            <div className="mt-1 flex items-center gap-2 text-sm"><Flame size={16} className="text-orange-400" />{s.profile?.streakDays}-day streak</div>
          </div>
          <div className="w-full max-w-xs">
            <div className="flex justify-between text-xs"><span className="font-bold">Lv {s.level.level} · {s.level.name}</span><span className="text-muted">{s.level.next ? `${s.level.toNext} XP to ${s.level.next.name}` : "Max level"}</span></div>
            <Progress value={s.level.progress * 100} className="mt-2" />
          </div>
        </div>
      </Card>

      {artists.length === 0 && (
        <Card className="text-center">
          <div className="font-display text-lg font-bold">Find your artists</div>
          <p className="mt-1 text-sm text-muted">Join a community to get quests and rewards.</p>
          <Link href="/discover" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-pink-300">Discover artists <ArrowRight size={14} /></Link>
        </Card>
      )}

      {artists.length > 0 && (
        <div className="flex gap-4 overflow-x-auto pb-1">
          {artists.map((a) => (
            <Link key={a.id} href={`/artist/${a.slug}`} className="w-24 shrink-0 text-center">
              <ArtistArt hue={a.hue} hue2={a.hue2} name={a.name} className="aspect-square" rounded="rounded-full" />
              <div className="mt-1.5 truncate text-xs font-semibold">{a.name}</div>
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section>
            <SectionTitle action={<Link href="/quests" className="text-xs text-muted hover:text-foreground">All quests</Link>}>Today&apos;s quests for you</SectionTitle>
            <div className="space-y-3">
              {quests.length === 0 && <Card className="text-sm text-muted">All caught up! 🎉</Card>}
              {quests.map((q) => <QuestCard key={q.id} q={q} />)}
            </div>
          </section>
          <section>
            <SectionTitle>Your feed</SectionTitle>
            <div className="space-y-4">{posts.map((p) => <PostCard key={p.id} p={p} />)}</div>
          </section>
        </div>
        <aside className="space-y-6">
          {unlock && <UnlockCard c={unlock} coins={s.coins} />}
          {polls.map((p) => <PollCard key={p.id} poll={p} />)}
        </aside>
      </div>
    </div>
  );
}
