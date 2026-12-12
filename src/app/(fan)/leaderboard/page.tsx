import Link from "next/link";
import { Crown } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireFan } from "@/lib/session";
import { leaderboard, segmentLabel } from "@/lib/game";
import { followedArtistIds } from "@/lib/views";
import { Avatar, Badge, Card, cn, fmt } from "@/components/ui";

export default async function Leaderboard({ searchParams }: { searchParams: Promise<{ artist?: string }> }) {
  const user = await requireFan();
  const db = getDb();
  const { artist: slug } = await searchParams;
  const followed = followedArtistIds(user.id);
  const artists = db.artists.filter((a) => followed.includes(a.id));
  const artist = db.artists.find((a) => a.slug === slug) ?? artists[0] ?? db.artists[0];
  const rows = leaderboard(artist.id);
  const podium = rows.slice(0, 3);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Leaderboard</h1>
        <p className="mt-1 text-muted">Top fans by XP earned in each artist community.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {artists.map((a) => (
          <Link key={a.id} href={`/leaderboard?artist=${a.slug}`} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", a.id === artist.id ? "border-primary bg-primary/20" : "border-border text-muted")}>{a.name}</Link>
        ))}
      </div>
      <div className="grid grid-cols-3 items-end gap-3">
        {[podium[1], podium[0], podium[2]].map((r, i) => r && (
          <Card key={r.user.id} className={cn("text-center", i === 1 && "glow pb-8")}>
            {i === 1 && <Crown className="mx-auto mb-1 text-amber-300" />}
            <Avatar name={r.user.name} hue={r.user.avatarHue} size={i === 1 ? 64 : 48} className="mx-auto" />
            <div className="mt-2 truncate text-sm font-bold">{r.user.name}</div>
            <div className="text-xs text-muted">{fmt(r.xp)} XP</div>
            <div className="font-display mt-1 text-2xl font-bold text-gradient">#{i === 1 ? 1 : i === 0 ? 2 : 3}</div>
          </Card>
        ))}
      </div>
      <Card className="p-2">
        {rows.map((r, i) => (
          <div key={r.user.id} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", r.user.id === user.id && "bg-primary/15 border border-primary/30")}>
            <span className="w-6 text-center font-bold text-muted">{i + 1}</span>
            <Avatar name={r.user.name} hue={r.user.avatarHue} size={34} />
            <div className="flex-1">
              <div className="text-sm font-semibold">{r.user.name} {r.user.id === user.id && <span className="text-pink-300">(you)</span>}</div>
              <div className="text-[11px] text-muted">{r.level.name}{r.segment ? ` · ${segmentLabel(r.segment)}` : ""}</div>
            </div>
            <Badge tone="primary">{fmt(r.xp)} XP</Badge>
          </div>
        ))}
      </Card>
    </div>
  );
}
