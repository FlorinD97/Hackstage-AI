import Link from "next/link";
import { BadgeCheck, Users } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireFan } from "@/lib/session";
import { ArtistArt, Badge, Card, fmt } from "@/components/ui";
import { FollowButton } from "@/components/fan";

export default async function Discover() {
  const user = await requireFan();
  const db = getDb();
  const profile = db.fanProfiles.find((p) => p.userId === user.id);
  return (
    <div>
      <h1 className="font-display text-3xl font-bold">Discover artists</h1>
      <p className="mt-1 text-muted">Join communities, unlock quests and become part of the story.</p>
      {profile?.segment === "new" && (
        <Card className="mt-4 border-primary/40 text-sm">✨ New here? Join <b>Nova Lux</b> to get a discovery mission and a welcome bonus.</Card>
      )}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {db.artists.map((a) => {
          const following = db.memberships.some((m) => m.userId === user.id && m.artistId === a.id);
          const members = db.memberships.filter((m) => m.artistId === a.id).length;
          const live = db.challenges.some((c) => c.artistId === a.id && !c.unlockedAt);
          return (
            <Card key={a.id} className="group p-0 overflow-hidden">
              <Link href={`/artist/${a.slug}`}>
                <ArtistArt hue={a.hue} hue2={a.hue2} name={a.name} className="aspect-[16/10] transition group-hover:scale-[1.02]" rounded="rounded-none" />
              </Link>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <Link href={`/artist/${a.slug}`} className="font-display flex items-center gap-1.5 text-lg font-bold hover:underline">{a.name}{a.verified && <BadgeCheck size={16} className="text-purple-300" />}</Link>
                  {live && <Badge tone="accent">Unlock live</Badge>}
                </div>
                <div className="text-xs text-muted">{a.genre} · {fmt(a.monthlyListeners)} listeners · <Users size={11} className="inline" /> {members}</div>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{a.bio}</p>
                <div className="mt-4"><FollowButton artistId={a.id} following={following} /></div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
