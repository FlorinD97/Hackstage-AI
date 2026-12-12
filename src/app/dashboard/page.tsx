import Link from "next/link";
import { Users, Activity, Target, Inbox, Wand2, ArrowRight, Sparkles } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireArtist } from "@/lib/session";
import { leaderboard, nowMs, segmentLabel } from "@/lib/game";
import { unlockViews } from "@/lib/views";
import { Avatar, Badge, Button, Card, Progress, SectionTitle, StatTile, fmt, timeAgo } from "@/components/ui";
import { EngagementChart } from "@/components/charts";
import { Composer } from "@/components/artist";

export default async function Overview() {
  const { artist } = await requireArtist();
  const db = getDb();
  const members = db.memberships.filter((m) => m.artistId === artist.id);
  const now = nowMs();
  const weekAgo = now - 7 * 86_400_000;
  const tx = db.xpTransactions.filter((t) => t.artistId === artist.id && (t.refType !== "seed" || t.reason === "Quest activity"));
  const active7 = new Set(tx.filter((t) => new Date(t.createdAt).getTime() > weekAgo).map((t) => t.userId)).size;
  const questIds = new Set(db.quests.filter((q) => q.artistId === artist.id).map((q) => q.id));
  const completions = db.questCompletions.filter((c) => questIds.has(c.questId)).length + tx.filter((t) => t.reason === "Quest activity").length;
  const subs = db.submissions.filter((s) => s.artistId === artist.id);
  const pending = subs.filter((s) => s.status === "pending").length;

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now - (13 - i) * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return { day: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), value: tx.filter((t) => t.createdAt.startsWith(key)).length };
  });
  const board = leaderboard(artist.id).slice(0, 6);
  const unlocks = unlockViews(undefined, [artist.id]).filter((u) => !u.unlocked);
  const campaigns = db.campaigns.filter((c) => c.artistId === artist.id && c.status === "published");
  const segCounts = (["music", "creative", "new", "loyal"] as const).map((s) => ({ s, n: members.filter((m) => db.fanProfiles.find((p) => p.userId === m.userId)?.segment === s).length }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm text-muted">Good to see you,</div>
          <h1 className="font-display text-3xl font-bold">{artist.name} studio</h1>
        </div>
        <Link href="/dashboard/campaigns/new"><Button size="lg"><Wand2 size={18} />New AI campaign</Button></Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Community members" value={fmt(members.length)} icon={<Users size={16} />} hint={`${campaigns.length} live campaign${campaigns.length === 1 ? "" : "s"}`} />
        <StatTile label="Active fans (7d)" value={fmt(active7)} icon={<Activity size={16} />} hint={`${Math.round((active7 / Math.max(1, members.length)) * 100)}% of community`} />
        <StatTile label="Quests completed" value={fmt(completions)} icon={<Target size={16} />} hint="all-time" />
        <StatTile label="Fan submissions" value={fmt(subs.length)} icon={<Inbox size={16} />} hint={<span className="text-pink-300">{pending} awaiting review</span>} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <SectionTitle action={<Badge>last 14 days</Badge>}>Fan engagement</SectionTitle>
          <EngagementChart data={days} />
        </Card>
        <Card>
          <SectionTitle>Audience segments</SectionTitle>
          <div className="space-y-3">
            {segCounts.map(({ s, n }) => (
              <div key={s}>
                <div className="flex justify-between text-sm"><span>{segmentLabel(s)}</span><span className="font-bold">{n}</span></div>
                <Progress value={(n / Math.max(1, members.length)) * 100} className="mt-1 h-1.5" />
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">The AI uses these segments to personalize every quest you publish.</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <SectionTitle>Most engaged fans</SectionTitle>
          <div className="space-y-2.5">
            {board.map((r, i) => (
              <div key={r.user.id} className="flex items-center gap-3">
                <span className="w-4 text-xs font-bold text-muted">{i + 1}</span>
                <Avatar name={r.user.name} hue={r.user.avatarHue} size={30} />
                <div className="flex-1 text-sm"><div className="font-semibold">{r.user.name}</div><div className="text-[11px] text-muted">{r.level.name}</div></div>
                <span className="text-sm font-bold">{fmt(r.xp)} XP</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <SectionTitle>Community unlocks</SectionTitle>
          <div className="space-y-4">
            {unlocks.map((u) => (
              <div key={u.id}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{u.title}</span><span className="text-muted">{Math.floor(u.pct)}%</span></div>
                <Progress value={u.pct} className="mt-1.5" />
                <div className="mt-1 text-[11px] text-muted">{u.total.toLocaleString()} / {u.goal.toLocaleString()} · {u.contributors} contributors</div>
              </div>
            ))}
            {unlocks.length === 0 && <div className="text-sm text-muted">No active unlocks.</div>}
          </div>
        </Card>
        <Card>
          <SectionTitle action={<Link href="/dashboard/submissions" className="text-xs text-muted hover:text-foreground">Review</Link>}>Latest fan ideas</SectionTitle>
          <div className="space-y-3">
            {subs.slice(0, 4).map((s) => {
              const u = db.users.find((x) => x.id === s.userId)!;
              return (
                <div key={s.id} className="text-sm">
                  <div className="flex items-center justify-between"><span className="font-semibold">{s.title}</span><span className="text-[11px] text-muted">{timeAgo(s.createdAt)}</span></div>
                  <div className="text-xs text-muted">by {u.name}</div>
                </div>
              );
            })}
          </div>
          <Link href="/dashboard/analytics" className="mt-4 flex items-center gap-1 text-xs font-semibold text-pink-300"><Sparkles size={12} />See AI community insights <ArrowRight size={12} /></Link>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <SectionTitle>Talk to your community</SectionTitle>
          <Composer />
        </div>
      </div>
    </div>
  );
}
