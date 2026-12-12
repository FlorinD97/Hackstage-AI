import { notFound } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Headphones, Users, Trophy } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireFan } from "@/lib/session";
import { fanStats, leaderboard, segmentLabel } from "@/lib/game";
import { questViews, unlockViews, postViews, pollViews } from "@/lib/views";
import { ArtistArt, Avatar, Badge, Card, SectionTitle, fmt } from "@/components/ui";
import { FollowButton, PollCard, PostCard, QuestCard, SubmitIdeaForm, UnlockCard } from "@/components/fan";

export default async function ArtistCommunity({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireFan();
  const db = getDb();
  const artist = db.artists.find((a) => a.slug === slug);
  if (!artist) notFound();

  const following = db.memberships.some((m) => m.userId === user.id && m.artistId === artist.id);
  const members = db.memberships.filter((m) => m.artistId === artist.id).length;
  const stats = fanStats(user.id);
  const quests = following ? questViews(user.id, artist.id) : [];
  const unlocks = unlockViews(user.id, [artist.id]);
  const posts = postViews(user.id, [artist.id]);
  const polls = pollViews(user.id, [artist.id]);
  const board = leaderboard(artist.id).slice(0, 5);
  const myRank = leaderboard(artist.id).findIndex((r) => r.user.id === user.id) + 1;
  const liveCampaign = db.campaigns.filter((c) => c.artistId === artist.id && c.status === "published").sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl">
        <ArtistArt hue={artist.hue} hue2={artist.hue2} name={artist.name} className="h-56 md:h-72" rounded="rounded-3xl" />
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge tone="default" className="bg-black/40">{artist.genre}</Badge>
              <h1 className="font-display mt-2 flex items-center gap-2 text-4xl font-bold md:text-5xl">
                {artist.name} {artist.verified && <BadgeCheck className="text-purple-300" />}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-white/80">{artist.bio}</p>
              <div className="mt-3 flex gap-4 text-xs text-white/70">
                <span className="flex items-center gap-1"><Headphones size={14} />{fmt(artist.monthlyListeners)} monthly listeners</span>
                <span className="flex items-center gap-1"><Users size={14} />{members} on FanStage</span>
              </div>
            </div>
            <FollowButton artistId={artist.id} following={following} />
          </div>
        </div>
      </section>

      {liveCampaign && (
        <Card className="flex flex-wrap items-center gap-3 border-accent/40 bg-gradient-to-r from-accent/15 to-primary/10">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-pink-500" /></span>
          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-pink-300">Live campaign</div>
            <div className="font-display font-bold">{liveCampaign.title}</div>
            <div className="text-sm text-muted">{liveCampaign.description}</div>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {following ? (
            <section>
              <SectionTitle action={<Badge tone="primary">You: {segmentLabel(stats.profile!.segment)}</Badge>}>Your quests</SectionTitle>
              <div className="space-y-3">
                {quests.length === 0 && <Card className="text-sm text-muted">No quests right now. Check back soon!</Card>}
                {quests.map((q) => <QuestCard key={q.id} q={q} />)}
              </div>
            </section>
          ) : (
            <Card className="text-center">
              <div className="font-display text-lg font-bold">Join {artist.name}&apos;s community</div>
              <p className="mt-1 text-sm text-muted">Unlock personalized quests, earn XP and FanCoins, and help shape what comes next.</p>
              <div className="mt-4 flex justify-center"><FollowButton artistId={artist.id} following={false} /></div>
            </Card>
          )}

          {unlocks.filter((u) => !u.unlocked).slice(0, 1).map((u) => <UnlockCard key={u.id} c={u} coins={following ? stats.coins : undefined} hero />)}

          {following && <SubmitIdeaForm artistId={artist.id} artistName={artist.name} campaignId={liveCampaign?.id} campaignTitle={liveCampaign?.title} />}

          <section>
            <SectionTitle>Community feed</SectionTitle>
            <div className="space-y-4">{posts.map((p) => <PostCard key={p.id} p={p} />)}</div>
          </section>
        </div>

        <aside className="space-y-6">
          {polls.map((p) => <PollCard key={p.id} poll={p} />)}
          {unlocks.slice(1).map((u) => <UnlockCard key={u.id} c={u} coins={following ? stats.coins : undefined} />)}
          <Card>
            <SectionTitle action={<Link href={`/leaderboard?artist=${artist.slug}`} className="text-xs text-muted hover:text-foreground">See all</Link>}>
              <span className="flex items-center gap-2"><Trophy size={18} className="text-amber-300" /> Top fans</span>
            </SectionTitle>
            <div className="space-y-2.5">
              {board.map((r, i) => (
                <div key={r.user.id} className={`flex items-center gap-3 rounded-xl p-1.5 ${r.user.id === user.id ? "bg-primary/15" : ""}`}>
                  <span className="w-5 text-center text-sm font-bold text-muted">{i + 1}</span>
                  <Avatar name={r.user.name} hue={r.user.avatarHue} size={30} />
                  <div className="flex-1 text-sm"><div className="font-semibold">{r.user.name}</div><div className="text-[11px] text-muted">{r.level.name}</div></div>
                  <span className="text-sm font-bold">{fmt(r.xp)}</span>
                </div>
              ))}
            </div>
            {myRank > 5 && <div className="mt-3 rounded-xl bg-primary/10 p-2 text-center text-xs">You&apos;re #{myRank}. Complete quests to climb!</div>}
          </Card>
        </aside>
      </div>
    </div>
  );
}
