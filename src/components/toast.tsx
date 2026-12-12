"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Coins, Sparkles, Trophy, AlertCircle, LockOpen, Zap } from "lucide-react";
import type { ActionResult } from "@/lib/game";
import type { Result } from "@/app/actions";

type Toast = { id: number; kind: "success" | "error"; title: string; result?: Partial<ActionResult> };

const Ctx = React.createContext<{ push: (t: Omit<Toast, "id">) => void }>({ push: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const push = React.useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((x) => [...x, { ...t, id }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), t.result?.levelUp || t.result?.unlocked ? 6500 : 4000);
  }, []);
  return (
    <Ctx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:pr-6">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-pop pointer-events-auto w-full max-w-sm rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ${t.kind === "error" ? "border-red-500/40 bg-red-950/80" : "border-primary/40 bg-[#1a0f2e]/95 glow"}`}>
            <div className="flex items-start gap-3">
              {t.kind === "error" ? <AlertCircle className="mt-0.5 text-red-300" size={18} /> : <Sparkles className="mt-0.5 text-pink-300" size={18} />}
              <div className="flex-1">
                <div className="text-sm font-semibold">{t.title}</div>
                {t.result && (
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                    {!!t.result.xp && t.result.xp > 0 && <span className="flex items-center gap-1 rounded-full bg-primary/20 px-2 py-1 text-purple-200"><Zap size={12} />+{t.result.xp} XP</span>}
                    {!!t.result.coins && (
                      <span className="flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-1 text-amber-200"><Coins size={12} />{t.result.coins > 0 ? "+" : ""}{t.result.coins} FanCoins</span>
                    )}
                    {t.result.contributedToChallenge && <span className="rounded-full bg-accent/15 px-2 py-1 text-pink-200">+{t.result.contributedToChallenge.amount} to community unlock</span>}
                  </div>
                )}
                {t.result?.levelUp && <div className="mt-2 flex items-center gap-1.5 text-sm font-bold text-gradient"><Trophy size={14} className="text-pink-300" />Level up! You are now a {t.result.levelUp}</div>}
                {t.result?.achievements?.map((a) => <div key={a} className="mt-1 text-xs text-amber-200">🏅 Achievement unlocked: {a}</div>)}
                {t.result?.unlocked && <div className="mt-2 flex items-center gap-1.5 text-sm font-bold text-green-300"><LockOpen size={14} />Community goal reached! Reward unlocked for everyone.</div>}
                {t.result?.code && <div className="mt-2 rounded-lg bg-black/40 px-2 py-1 font-mono text-xs">Code: {t.result.code}</div>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  return React.useContext(Ctx);
}

/** Run a server action, show a reward toast, refresh server components. */
export function useAction() {
  const { push } = useToast();
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const run = React.useCallback(
    <T,>(fn: () => Promise<Result<T>>, opts?: { success?: string | ((d: T) => string); onSuccess?: (d: T) => void; silent?: boolean }) => {
      start(async () => {
        const r = await fn();
        if (!r.ok) {
          push({ kind: "error", title: r.error });
          return;
        }
        const d = r.data as T & Partial<ActionResult>;
        if (!opts?.silent) {
          const title = typeof opts?.success === "function" ? opts.success(r.data) : opts?.success ?? (d && typeof d === "object" && "message" in d ? String(d.message) : "Done!");
          push({ kind: "success", title, result: d && typeof d === "object" ? d : undefined });
        }
        opts?.onSuccess?.(r.data);
        router.refresh();
      });
    },
    [push, router],
  );
  return { run, pending };
}
