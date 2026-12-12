"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Target, Flame, Gift, Trophy, User, LayoutDashboard, Wand2, Megaphone, Inbox, BarChart3, Award } from "lucide-react";
import { cn } from "./ui";

const FAN = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/quests", label: "Quests", icon: Target },
  { href: "/challenges", label: "Unlocks", icon: Flame },
  { href: "/rewards", label: "Rewards", icon: Gift },
  { href: "/leaderboard", label: "Ranks", icon: Trophy },
  { href: "/profile", label: "Profile", icon: User },
];

export function FanNav({ mobile }: { mobile?: boolean }) {
  const path = usePathname();
  if (mobile) {
    return (
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-[#0b0614]/95 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-5">
          {FAN.filter((f) => !["/discover", "/leaderboard"].includes(f.href)).map((f) => {
            const active = path.startsWith(f.href);
            return (
              <Link key={f.href} href={f.href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium", active ? "text-pink-300" : "text-muted")}>
                <f.icon size={20} />
                {f.label}
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {FAN.map((f) => {
        const active = path.startsWith(f.href);
        return (
          <Link key={f.href} href={f.href} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition", active ? "bg-primary/15 text-foreground" : "text-muted hover:text-foreground")}>
            <f.icon size={15} />
            {f.label}
          </Link>
        );
      })}
    </nav>
  );
}

const ARTIST = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/campaigns/new", label: "AI Campaign Generator", icon: Wand2 },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: Megaphone, exact: true },
  { href: "/dashboard/submissions", label: "Fan submissions", icon: Inbox },
  { href: "/dashboard/analytics", label: "Community insights", icon: BarChart3 },
  { href: "/dashboard/rewards", label: "Rewards", icon: Award },
];

export function ArtistNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {ARTIST.map((f) => {
        const active = f.exact ? path === f.href : path.startsWith(f.href);
        return (
          <Link key={f.href} href={f.href} className={cn("flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition", active ? "bg-gradient-to-r from-primary/25 to-accent/10 text-foreground border border-primary/30" : "text-muted hover:bg-white/5 hover:text-foreground border border-transparent")}>
            <f.icon size={17} />
            {f.label}
          </Link>
        );
      })}
    </nav>
  );
}
