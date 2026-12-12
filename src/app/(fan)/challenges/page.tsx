import { requireFan } from "@/lib/session";
import { fanStats } from "@/lib/game";
import { followedArtistIds, unlockViews } from "@/lib/views";
import { Card } from "@/components/ui";
import { UnlockCard } from "@/components/fan";

export default async function Challenges() {
  const user = await requireFan();
  const s = fanStats(user.id);
  const unlocks = unlockViews(user.id, followedArtistIds(user.id));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Community unlocks</h1>
        <p className="mt-1 text-muted">Pool your points with other fans. When the goal is hit, everyone gets the reward.</p>
      </div>
      {unlocks.length === 0 && <Card className="text-sm text-muted">No active challenges in your communities yet.</Card>}
      {unlocks[0] && <UnlockCard c={unlocks[0]} coins={s.coins} hero />}
      <div className="grid gap-5 md:grid-cols-2">{unlocks.slice(1).map((u) => <UnlockCard key={u.id} c={u} coins={s.coins} />)}</div>
    </div>
  );
}
