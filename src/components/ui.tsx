import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import * as React from "react";
import { Bot, FlaskConical } from "lucide-react";

// Lightweight shadcn/ui-style primitives (same API conventions, no CLI step needed).

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "outline" | "danger";
export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-10 px-5 text-sm",
        size === "lg" && "h-12 px-7 text-base",
        variant === "primary" && "bg-gradient-to-r from-primary-2 to-accent text-white shadow-lg shadow-primary/25 hover:brightness-110",
        variant === "secondary" && "bg-surface-2 text-foreground border border-border hover:border-primary/60",
        variant === "outline" && "border border-primary/50 text-primary hover:bg-primary/10",
        variant === "ghost" && "text-muted hover:text-foreground hover:bg-white/5",
        variant === "danger" && "bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25",
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("glass rounded-2xl p-5", className)} {...props} />;
}

export function Badge({ className, tone = "default", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "default" | "primary" | "accent" | "success" | "warning" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        tone === "default" && "bg-white/5 text-muted border border-border",
        tone === "primary" && "bg-primary/15 text-purple-300 border border-primary/30",
        tone === "accent" && "bg-accent/15 text-pink-300 border border-accent/30",
        tone === "success" && "bg-success/15 text-green-300 border border-success/30",
        tone === "warning" && "bg-warning/15 text-amber-300 border border-warning/30",
        className,
      )}
      {...props}
    />
  );
}

export function Progress({ value, className, barClassName, shimmer }: { value: number; className?: string; barClassName?: string; shimmer?: boolean }) {
  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-white/10", className)}>
      <div
        className={cn("relative h-full overflow-hidden rounded-full bg-gradient-to-r from-primary-2 via-primary to-accent transition-[width] duration-1000 ease-out", shimmer && "shimmer", barClassName)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("h-10 w-full rounded-xl border border-border bg-black/30 px-3 text-sm outline-none placeholder:text-muted/60 focus:border-primary", props.className)} />;
}
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn("w-full rounded-xl border border-border bg-black/30 p-3 text-sm outline-none placeholder:text-muted/60 focus:border-primary", props.className)} />;
}

export function Avatar({ name, hue, size = 36, className }: { name: string; hue: number; size?: number; className?: string }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div
      className={cn("flex shrink-0 items-center justify-center rounded-full font-bold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${hue} 80% 55%), hsl(${(hue + 50) % 360} 80% 45%))` }}
    >
      {initials}
    </div>
  );
}

/** Generated album-art style cover so the demo needs no external images. */
export function ArtistArt({ hue, hue2, name, className, rounded = "rounded-2xl" }: { hue: number; hue2: number; name: string; className?: string; rounded?: string }) {
  const seed = name.length;
  return (
    <div className={cn("relative overflow-hidden", rounded, className)} style={{ background: `linear-gradient(135deg, hsl(${hue} 85% 30%), hsl(${hue2} 85% 45%))` }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-70" preserveAspectRatio="xMidYMid slice">
        <circle cx={30 + (seed % 5) * 8} cy="40" r="28" fill={`hsl(${hue2} 95% 65% / 0.55)`} />
        <circle cx="72" cy={62 - (seed % 4) * 5} r="22" fill={`hsl(${hue} 95% 70% / 0.45)`} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={10 + i * 14} y={78 - ((seed * (i + 3)) % 30)} width="6" height={((seed * (i + 3)) % 30) + 12} rx="3" fill="white" opacity="0.25" />
        ))}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
    </div>
  );
}

export function AiBadge({ source, model }: { source: "ai" | "mock"; model?: string }) {
  return source === "ai" ? (
    <Badge tone="primary" title={model}>
      <Bot size={12} /> Generated by {model?.startsWith("gemini") ? "Gemini" : model?.startsWith("claude") ? "Claude" : "AI"}
    </Badge>
  ) : (
    <Badge tone="warning" title="No AI key configured or the AI provider was unavailable. Deterministic demo output.">
      <FlaskConical size={12} /> Mock AI (demo fallback)
    </Badge>
  );
}

export function StatTile({ label, value, icon, hint, className }: { label: string; value: React.ReactNode; icon?: React.ReactNode; hint?: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("p-4", className)}>
      <div className="flex items-center justify-between text-xs font-medium text-muted">
        {label}
        {icon}
      </div>
      <div className="mt-2 font-display text-2xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </Card>
  );
}

export function SectionTitle({ children, action, className }: { children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between", className)}>
      <h2 className="font-display text-lg font-bold">{children}</h2>
      {action}
    </div>
  );
}

export function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { notation: n >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
