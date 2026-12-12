import { Coins, Lock, Ticket, Sparkles, Shirt, Clock, Video, Star } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireFan } from "@/lib/session";
import { fanStats, LEVELS } from "@/lib/game";
import { followedArtistIds } from "@/lib/views";
import { Badge, Card, cn } from "@/components/ui";
import { RedeemButton } from "@/components/fan";

const CAT_ICON = { digital: Sparkles, "early-access": Clock, merch: Shirt, tickets: Ticket, meet: Video, backstage: Star };

export default async function Rewards() {
  const user = await requireFan();
  const db = getDb();
  const s = fanStats(user.id);
  const followed = followedArtistIds(user.id);
  const rewards = db.rewards.filter((r) => followed.includes(r.artistId)).sort((a, b) => a.cost - b.cost);
  const mine = db.redemptions.filter((r) => r.userId === user.id);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Rewards marketplace</h1>
          <p className="mt-1 text-muted">Spend FanCoins on exclusive experiences. Higher tiers need a higher fan level.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 font-display text-xl font-bold text-amber-200"><Coins />{s.coins.toLocaleString()}</div>
      </div>
      {mine.length > 0 && (
        <Card>
          <div className="mb-2 text-sm font-bold">Your redeemed rewards</div>
          <div className="flex flex-wrap gap-2">
            {mine.map((m) => {
              const r = db.rewards.find((x) => x.id === m.rewardId)!;
              return <div key={m.id} className="rounded-xl bg-white/5 px-3 py-2 text-xs"><div className="font-semibold">{r.name}</div><div className="font-mono text-muted">{m.code}</div></div>;
            })}
          </div>
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rewards.map((r) => {
          const artist = db.artists.find((a) => a.id === r.artistId)!;
          const Icon = CAT_ICON[r.category];
          const claimed = mine.some((m) => m.rewardId === r.id);
          const left = r.stock - db.redemptions.filter((x) => x.rewardId === r.id).length;
          const levelLocked = s.level.level < r.minLevel;
          const poor = s.coins < r.cost;
          return (
            <Card key={r.id} className={cn("flex flex-col", levelLocked && "opacity-70")}>
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: `linear-gradient(135deg, hsl(${artist.hue} 80% 35%), hsl(${artist.hue2} 80% 45%))` }}><Icon size={20} /></div>
                <Badge tone={levelLocked ? "default" : "primary"}>{levelLocked && <Lock size={10} />}{LEVELS[r.minLevel - 1].name}+</Badge>
              </div>
              <div className="font-display mt-3 font-bold">{r.name}</div>
              <div className="text-xs text-muted">{artist.name}</div>
              <p className="mt-1 flex-1 text-sm text-muted">{r.description}</p>
              <div className="mt-4 flex items-center justify-between">
                <div><div className="flex items-center gap-1 font-bold text-amber-200"><Coins size={15} />{r.cost.toLocaleString()}</div><div className="text-[11px] text-muted">{left} left</div></div>
                <RedeemButton rewardId={r.id} disabled={claimed || levelLocked || poor || left <= 0} label={claimed ? "Claimed" : levelLocked ? "Locked" : poor ? "Need more" : "Redeem"} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
