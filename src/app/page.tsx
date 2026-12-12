import Link from "next/link";
import { Sparkles, Wand2, Users, Trophy, LockOpen, BarChart3, ArrowRight, Music2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { fanStats } from "@/lib/game";
import { signIn } from "./actions";
import { ArtistArt, Avatar, Badge, Card, fmt } from "@/components/ui";
import { aiStatus } from "@/lib/ai";
import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";

const PERSONA_COPY: Record<string, string> = {
  creative: "Creative fan: gets content-creation quests",
  music: "Music enthusiast: gets quizzes & trivia",
  new: "New fan: gets discovery missions",
  loyal: "Loyal fan: gets exclusive challenges",
};

export default async function Landing() {
  const db = getDb();
  const personas = ["u_ana", "u_dan", "u_sam", "u_lea"].map((id) => {
    const u = db.users.find((x) => x.id === id)!;
    return { u, s: fanStats(id) };
  });
  const ai = aiStatus();

  return (
    <main className="mx-auto max-w-6xl px-5 pb-20">
      <nav className="flex items-center justify-between py-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Badge tone={ai.enabled ? "primary" : "warning"}>{ai.enabled ? `AI: ${ai.provider} · ${ai.model}` : "AI: mock mode"}</Badge>
        </div>
      </nav>

      <section className="grid items-center gap-10 py-10 md:grid-cols-2 md:py-16">
        <div className="animate-in">
          <Badge tone="accent"><Sparkles size={12} /> HackStage AI 2026</Badge>
          <h1 className="font-display mt-5 text-5xl font-bold leading-[1.05] md:text-6xl">
            Don&apos;t just follow the artist. <span className="text-gradient">Become part of their story.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            FanStage turns passive listeners into superfans with AI-generated quests, creative co-creation, community unlocks and real rewards. Artists stay in control.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <form action={signIn.bind(null, "u_nova", "/dashboard/campaigns/new")}>
              <button className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-primary-2 to-accent px-7 font-semibold text-white shadow-lg shadow-primary/30 hover:brightness-110 cursor-pointer">
                <Wand2 size={18} /> I&apos;m an artist
              </button>
            </form>
            <form action={signIn.bind(null, "u_ana", "/artist/nova-lux")}>
              <button className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-surface-2 px-7 font-semibold hover:border-primary/60 cursor-pointer">
                <Music2 size={18} /> I&apos;m a fan
              </button>
            </form>
          </div>
        </div>
        <div className="relative">
          <div className="grid grid-cols-3 gap-3">
            {db.artists.slice(0, 6).map((a, i) => (
              <div key={a.id} className={`animate-in ${i % 2 ? "translate-y-6" : ""}`} style={{ animationDelay: `${i * 70}ms` }}>
                <ArtistArt hue={a.hue} hue2={a.hue2} name={a.name} className="aspect-square" />
                <div className="mt-2 text-sm font-semibold">{a.name}</div>
                <div className="text-xs text-muted">{a.genre}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Wand2, title: "AI Campaign Generator", body: "Artists describe a release in plain words. AI drafts the campaign, quests, quizzes, rewards and milestones." },
          { icon: Users, title: "Personalized quests", body: "Music lovers get quizzes, creators get challenges, newcomers get discovery missions, loyal fans get exclusives." },
          { icon: LockOpen, title: "Community Unlock", body: "Fans pool points toward a shared goal, like an unreleased preview, and unlock it together." },
          { icon: Trophy, title: "XP + FanCoins", body: "Permanent levels from Listener to Legend, plus spendable FanCoins for real rewards." },
          { icon: Sparkles, title: "Co-creation", body: "Fans pitch music video scenes and promo concepts. Artists feature the best ones." },
          { icon: BarChart3, title: "Community intelligence", body: "AI clusters ideas, tracks sentiment and recommends next moves. First-party insights, no scraping." },
        ].map((f) => (
          <Card key={f.title} className="animate-in">
            <f.icon className="text-pink-300" size={22} />
            <div className="font-display mt-3 font-bold">{f.title}</div>
            <p className="mt-1 text-sm text-muted">{f.body}</p>
          </Card>
        ))}
      </section>

      <section id="demo" className="mt-16">
        <h2 className="font-display text-2xl font-bold">Jump into the demo</h2>
        <p className="mt-1 text-muted">Pick a persona. Each fan type sees different AI-personalized quests.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-5">
          <form action={signIn.bind(null, "u_nova", "/dashboard")} className="md:col-span-1">
            <button className="glass glow h-full w-full rounded-2xl p-4 text-left transition hover:-translate-y-1 cursor-pointer">
              <Avatar name="Nova Lux" hue={285} size={44} />
              <div className="mt-3 font-semibold">Nova Lux</div>
              <div className="text-xs text-muted">Artist dashboard</div>
              <Badge tone="accent" className="mt-3">Artist</Badge>
            </button>
          </form>
          {personas.map(({ u, s }) => (
            <form key={u.id} action={signIn.bind(null, u.id, "/home")}>
              <button className="glass h-full w-full rounded-2xl p-4 text-left transition hover:-translate-y-1 hover:border-primary/50 cursor-pointer">
                <Avatar name={u.name} hue={u.avatarHue} size={44} />
                <div className="mt-3 font-semibold">{u.name}</div>
                <div className="text-xs text-muted">{PERSONA_COPY[s.profile!.segment]}</div>
                <div className="mt-3 flex gap-2 text-[11px] text-muted">
                  <span>{s.level.name}</span>·<span>{fmt(s.xp)} XP</span>
                </div>
              </button>
            </form>
          ))}
        </div>
      </section>

      <footer className="mt-20 flex items-center justify-between border-t border-border pt-6 text-xs text-muted">
        <span>FanStage · fictional artists and fans for demo purposes</span>
        <Link href="#demo" className="flex items-center gap-1 hover:text-foreground">Start demo <ArrowRight size={12} /></Link>
      </footer>
    </main>
  );
}
