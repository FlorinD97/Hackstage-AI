import Link from "next/link";
import { Coins, Zap, LogOut } from "lucide-react";
import { requireFan } from "@/lib/session";
import { fanStats } from "@/lib/game";
import { FanNav } from "@/components/nav";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";

export default async function FanLayout({ children }: { children: React.ReactNode }) {
  const user = await requireFan();
  const s = fanStats(user.id);
  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-[#07040d]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Logo />
          <FanNav />
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-bold" title="XP (permanent progression)">
              <Zap size={13} className="text-purple-300" />
              {s.xp.toLocaleString()}
            </div>
            <div className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-bold text-amber-200" title="FanCoins (spendable)">
              <Coins size={13} />
              {s.coins.toLocaleString()}
            </div>
            <Link href="/profile" title={`${user.name} · ${s.level.name}`}>
              <Avatar name={user.name} hue={user.avatarHue} size={32} />
            </Link>
            <form action={signOut}>
              <button className="hidden rounded-full p-1.5 text-muted hover:text-foreground md:block cursor-pointer" title="Switch persona">
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <FanNav mobile />
    </div>
  );
}
