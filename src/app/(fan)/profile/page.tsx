import * as Icons from "lucide-react";
import { getDb } from "@/lib/db";
import { requireFan } from "@/lib/session";
import { fanStats, LEVELS, segmentLabel } from "@/lib/game";
import { Avatar, Badge, Card, Progress, SectionTitle, StatTile, cn, timeAgo } from "@/components/ui";
import { signOut } from "../../actions";

export default async function Profile() {
  const user = await requireFan();
  const db = getDb();
  const s = fanStats(user.id);
  const earned = new Set(s.achievements.map((a) => a.id));
  const history = [...db.xpTransactions.filter((t) => t.userId === user.id).map((t) => ({ ...t, unit: "XP" })), ...db.coinTransactions.filter((t) => t.userId === user.id).map((t) => ({ ...t, unit: "FC" }))]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12);
  const submissions = db.submissions.filter((x) => x.userId === user.id);
  const quests = db.questCompletions.filter((q) => q.userId === user.id).length;
  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center gap-5">
        <Avatar name={user.name} hue={user.avatarHue} size={80} />
        <div className="flex-1">
          <h1 className="font-display text-3xl font-bold">{user.name}</h1>
          <div className="text-sm text-muted">@{user.handle} · {segmentLabel(s.profile!.segment).replace(/s$/, "")}</div>
          {s.profile?.bio && <p className="mt-1 text-sm">{s.profile.bio}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">{s.profile?.interests.map((i) => <Badge key={i}>{i}</Badge>)}</div>
        </div>
        <form action={signOut}><button className="rounded-full border border-border px-4 py-2 text-sm text-muted hover:text-foreground cursor-pointer">Switch persona</button></form>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Level" value={`${s.level.level} · ${s.level.name}`} />
        <StatTile label="XP" value={s.xp.toLocaleString()} hint="permanent" />
        <StatTile label="FanCoins" value={s.coins.toLocaleString()} hint="spendable" />
        <StatTile label="Quests / ideas" value={`${quests} / ${submissions.length}`} />
      </div>

      <Card>
        <SectionTitle>Level journey</SectionTitle>
        <div className="grid grid-cols-5 gap-2">
          {LEVELS.map((l) => (
            <div key={l.level} className={cn("rounded-xl border p-3 text-center", s.level.level >= l.level ? "border-primary/50 bg-primary/15" : "border-border opacity-60")}>
              <div className="font-display text-lg font-bold">{l.level}</div>
              <div className="text-xs font-semibold">{l.name}</div>
              <div className="text-[10px] text-muted">{l.minXp} XP</div>
            </div>
          ))}
        </div>
        {s.level.next && <div className="mt-4"><Progress value={s.level.progress * 100} /><div className="mt-1 text-xs text-muted">{s.level.toNext} XP to {s.level.next.name}</div></div>}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Achievements</SectionTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {db.achievements.map((a) => {
              const Icon = (Icons as unknown as Record<string, React.ComponentType<{ size?: number }>>)[a.icon] ?? Icons.Award;
              const has = earned.has(a.id);
              return (
                <div key={a.id} className={cn("rounded-xl border p-3 text-center", has ? "border-amber-400/40 bg-amber-400/10" : "border-border opacity-40 grayscale")} title={a.description}>
                  <div className={cn("mx-auto flex h-10 w-10 items-center justify-center rounded-full", has ? "bg-amber-400/20 text-amber-200" : "bg-white/5")}><Icon size={20} /></div>
                  <div className="mt-2 text-xs font-semibold">{a.name}</div>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <SectionTitle>Recent activity</SectionTitle>
          <div className="space-y-2">
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between text-sm">
                <div><div>{h.reason}</div><div className="text-[11px] text-muted">{timeAgo(h.createdAt)}</div></div>
                <span className={cn("font-bold", h.amount < 0 ? "text-red-300" : h.unit === "XP" ? "text-purple-300" : "text-amber-300")}>{h.amount > 0 ? "+" : ""}{h.amount} {h.unit}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
