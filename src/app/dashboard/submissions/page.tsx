import { getDb } from "@/lib/db";
import { requireArtist } from "@/lib/session";
import { ArtistArt, Avatar, Badge, Card, cn, timeAgo } from "@/components/ui";
import { SubmissionActions } from "@/components/artist";
import Link from "next/link";

const KIND = { "music-video-idea": "Music video idea", "promo-concept": "Promo concept", artwork: "Artwork", lyric: "Lyric idea" };

export default async function Submissions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { artist } = await requireArtist();
  const { status = "all" } = await searchParams;
  const db = getDb();
  const all = db.submissions.filter((s) => s.artistId === artist.id);
  const subs = status === "all" ? all : all.filter((s) => s.status === status);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Fan submissions</h1>
        <p className="mt-1 text-muted">Creative ideas from your community. You decide what gets featured.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {["all", "pending", "featured", "accepted", "declined"].map((s) => (
          <Link key={s} href={`/dashboard/submissions?status=${s}`} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold capitalize", s === status ? "border-primary bg-primary/20" : "border-border text-muted")}>
            {s} <span className="text-muted">{s === "all" ? all.length : all.filter((x) => x.status === s).length}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subs.map((s) => {
          const u = db.users.find((x) => x.id === s.userId)!;
          const campaign = s.campaignId ? db.campaigns.find((c) => c.id === s.campaignId) : null;
          return (
            <Card key={s.id} className={cn("flex flex-col p-0 overflow-hidden", s.status === "featured" && "glow")}>
              <ArtistArt hue={s.imageHue ?? 280} hue2={((s.imageHue ?? 280) + 40) % 360} name={s.title} className="h-24" rounded="rounded-none" />
              <div className="flex flex-1 flex-col p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge>{KIND[s.kind]}</Badge>
                  {s.status !== "pending" && <Badge tone={s.status === "featured" ? "accent" : s.status === "accepted" ? "success" : "default"}>{s.status}</Badge>}
                  {campaign && <Badge tone="primary">{campaign.title}</Badge>}
                </div>
                <div className="font-display mt-2 font-bold">{s.title}</div>
                <p className="mt-1 flex-1 text-sm text-muted">{s.body}</p>
                <div className="mt-3 flex items-center gap-2 text-xs text-muted"><Avatar name={u.name} hue={u.avatarHue} size={22} />{u.name} · {timeAgo(s.createdAt)}</div>
                <div className="mt-3"><SubmissionActions id={s.id} status={s.status} /></div>
              </div>
            </Card>
          );
        })}
        {subs.length === 0 && <Card className="text-sm text-muted">Nothing here yet.</Card>}
      </div>
    </div>
  );
}
