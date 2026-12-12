import Link from "next/link";
import { Wand2, Target, Users, Inbox } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireArtist } from "@/lib/session";
import { unlockView } from "@/lib/views";
import { nowMs } from "@/lib/game";
import { AiBadge, Badge, Button, Card, Progress } from "@/components/ui";

export default async function Campaigns() {
  const { artist } = await requireArtist();
  const db = getDb();
  const now = nowMs();
  const campaigns = db.campaigns.filter((c) => c.artistId === artist.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Campaigns</h1>
          <p className="mt-1 text-muted">Everything you&apos;ve launched with your community.</p>
        </div>
        <Link href="/dashboard/campaigns/new"><Button><Wand2 size={16} />New AI campaign</Button></Link>
      </div>
      <div className="space-y-4">
        {campaigns.map((c) => {
          const quests = db.quests.filter((q) => q.campaignId === c.id);
          const qids = new Set(quests.map((q) => q.id));
          const completions = db.questCompletions.filter((x) => qids.has(x.questId));
          const participants = new Set(completions.map((x) => x.userId)).size;
          const subs = db.submissions.filter((s) => s.campaignId === c.id).length;
          const ch = db.challenges.find((x) => x.campaignId === c.id);
          const u = ch ? unlockView(ch.id) : null;
          const days = Math.max(0, Math.ceil((new Date(c.endsAt).getTime() - now) / 86_400_000));
          return (
            <Card key={c.id} className={c.status === "published" ? "border-primary/40" : ""}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={c.status === "published" ? "success" : c.status === "draft" ? "warning" : "default"}>{c.status === "published" ? "Live" : c.status}</Badge>
                    <AiBadge source={c.source} model={c.model} />
                    {c.status === "published" && <Badge>{days} days left</Badge>}
                  </div>
                  <div className="font-display mt-2 text-xl font-bold">{c.title}</div>
                  <p className="mt-1 text-sm text-muted">{c.description}</p>
                  <p className="mt-2 text-xs italic text-muted/80">&ldquo;{c.prompt}&rdquo;</p>
                </div>
              </div>
              {c.status !== "draft" && (
                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-white/5 p-3"><div className="flex items-center gap-1 text-xs text-muted"><Target size={12} />Quests</div><div className="font-bold">{quests.length}</div></div>
                  <div className="rounded-xl bg-white/5 p-3"><div className="flex items-center gap-1 text-xs text-muted"><Users size={12} />Participants</div><div className="font-bold">{participants}</div></div>
                  <div className="rounded-xl bg-white/5 p-3"><div className="flex items-center gap-1 text-xs text-muted"><Inbox size={12} />Fan ideas</div><div className="font-bold">{subs}</div></div>
                  <div className="rounded-xl bg-white/5 p-3"><div className="text-xs text-muted">Unlock</div>{u ? <><Progress value={u.pct} className="mt-1.5 h-1.5" /><div className="mt-1 text-[11px]">{u.total}/{u.goal}</div></> : <div className="font-bold">-</div>}</div>
                </div>
              )}
              {c.status === "draft" && <div className="mt-3 text-xs text-muted">Draft from the generator. Regenerate it in the AI Campaign Generator to publish.</div>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
