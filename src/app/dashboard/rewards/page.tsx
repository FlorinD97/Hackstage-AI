import { Coins } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireArtist } from "@/lib/session";
import { LEVELS } from "@/lib/game";
import { Badge, Card, SectionTitle } from "@/components/ui";
import { RewardForm } from "@/components/artist";

export default async function ArtistRewards() {
  const { artist } = await requireArtist();
  const db = getDb();
  const rewards = db.rewards.filter((r) => r.artistId === artist.id).sort((a, b) => a.cost - b.cost);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Rewards</h1>
        <p className="mt-1 text-muted">Configure what fans can redeem with FanCoins. Every claim is validated server-side: one per fan, stock and level enforced.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="p-2">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 px-3 py-2 text-xs font-semibold uppercase text-muted"><span>Reward</span><span>Cost</span><span>Claimed</span><span>Min level</span></div>
          {rewards.map((r) => {
            const claimed = db.redemptions.filter((x) => x.rewardId === r.id).length;
            return (
              <div key={r.id} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-4 rounded-xl px-3 py-2.5 hover:bg-white/5">
                <div><div className="text-sm font-semibold">{r.name}</div><div className="text-xs text-muted">{r.category}</div></div>
                <span className="flex items-center gap-1 text-sm font-bold text-amber-200"><Coins size={13} />{r.cost}</span>
                <span className="text-sm">{claimed}/{r.stock}</span>
                <Badge>{LEVELS[r.minLevel - 1].name}</Badge>
              </div>
            );
          })}
        </Card>
        <div><SectionTitle>New reward</SectionTitle><RewardForm /></div>
      </div>
    </div>
  );
}
