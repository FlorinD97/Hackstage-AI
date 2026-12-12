import Link from "next/link";
import { LogOut, ExternalLink } from "lucide-react";
import { requireArtist } from "@/lib/session";
import { ArtistNav } from "@/components/nav";
import { Logo } from "@/components/logo";
import { ArtistArt, Badge } from "@/components/ui";
import { aiStatus } from "@/lib/ai";
import { signOut } from "../actions";
import { ResetDemoButton } from "@/components/artist";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { artist } = await requireArtist();
  const ai = aiStatus();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[260px_1fr]">
      <aside className="border-b border-border bg-[#0a0612]/90 p-4 md:sticky md:top-0 md:h-screen md:border-b-0 md:border-r md:p-5">
        <div className="flex items-center justify-between md:block">
          <Logo />
          <Badge tone="accent" className="md:mt-3">Artist studio</Badge>
        </div>
        <div className="my-5 hidden items-center gap-3 rounded-2xl border border-border bg-surface p-3 md:flex">
          <ArtistArt hue={artist.hue} hue2={artist.hue2} name={artist.name} className="h-11 w-11" rounded="rounded-xl" />
          <div className="min-w-0">
            <div className="truncate font-bold">{artist.name}</div>
            <div className="text-xs text-muted">{artist.genre}</div>
          </div>
        </div>
        <div className="mt-3 md:mt-0"><ArtistNav /></div>
        <div className="mt-6 hidden space-y-2 md:block">
          <div className={`rounded-xl border p-3 text-xs ${ai.enabled ? "border-primary/40 bg-primary/10" : "border-warning/40 bg-warning/10"}`}>
            <div className="font-semibold">{ai.enabled ? `${ai.provider} connected` : "Mock AI mode"}</div>
            <div className="text-muted">{ai.enabled ? ai.model : "Set GEMINI_API_KEY for live AI"}</div>
          </div>
          <Link href={`/`} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted hover:text-foreground"><ExternalLink size={14} />Switch to a fan persona</Link>
          <ResetDemoButton />
          <form action={signOut}><button className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted hover:text-foreground cursor-pointer"><LogOut size={14} />Sign out</button></form>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl p-4 md:p-8">{children}</main>
    </div>
  );
}
