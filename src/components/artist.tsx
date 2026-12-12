"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Wand2, Loader2, Rocket, Check, X, Star, RotateCcw, Zap, Coins, Lock, Gift, Flag, Sparkles, Brain, Palette, Compass, Crown, Target, Megaphone, Vote, Plus } from "lucide-react";
import { AiBadge, Badge, Button, Card, Input, Textarea, cn } from "./ui";
import { useAction, useToast } from "./toast";
import {
  generateCampaignAction, publishCampaignAction, reviewSubmissionAction, generateInsightsAction, resetDemo, createPostAction, createPollAction, createRewardAction,
} from "@/app/actions";
import type { CampaignPlan } from "@/lib/ai/schemas";

export function ResetDemoButton() {
  const { push } = useToast();
  const router = useRouter();
  const [pending, start] = React.useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await resetDemo();
          push({ kind: "success", title: "Demo data reset to seed" });
          router.refresh();
        })
      }
      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted hover:text-foreground cursor-pointer"
    >
      <RotateCcw size={14} className={pending ? "animate-spin" : ""} /> Reset demo data
    </button>
  );
}

// ---------- AI Campaign Generator ----------

const EXAMPLES = [
  "I am releasing a new summer song called \"Golden Hour Static\" next Friday. I want to increase engagement and encourage fans to create promotional content.",
  "We announce our autumn tour in two weeks. Get fans voting for bonus cities and reward the ones who've supported us longest.",
  "My album 'Afterglow Club' drops next month. I want new listeners to discover the back catalogue and superfans to feel like insiders.",
];

const SEG_ICON = { music: Brain, creative: Palette, new: Compass, loyal: Crown, all: Target };
const SEG_LABEL = { music: "Music enthusiasts", creative: "Creative fans", new: "New fans", loyal: "Loyal fans", all: "Everyone" };
const STEPS = ["Reading your goal", "Profiling your fan segments", "Designing quests & quizzes", "Balancing rewards & milestones"];

export function CampaignGenerator() {
  const { push } = useToast();
  const router = useRouter();
  const [prompt, setPrompt] = React.useState("");
  const [pending, start] = React.useTransition();
  const [publishing, startPublish] = React.useTransition();
  const [step, setStep] = React.useState(0);
  const [result, setResult] = React.useState<{ id: string; source: "ai" | "mock"; model: string; data: CampaignPlan } | null>(null);
  const [plan, setPlan] = React.useState<CampaignPlan | null>(null);
  const [enabled, setEnabled] = React.useState<boolean[]>([]);

  React.useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 1400);
    return () => clearInterval(t);
  }, [pending]);

  const generate = () => {
    setStep(0);
    start(async () => {
      const r = await generateCampaignAction(prompt);
      if (!r.ok) return push({ kind: "error", title: r.error });
      setResult(r.data);
      setPlan(r.data.data);
      setEnabled(r.data.data.quests.map(() => true));
    });
  };

  const publish = () =>
    startPublish(async () => {
      if (!result || !plan) return;
      const r = await publishCampaignAction(result.id, plan, enabled);
      if (!r.ok) return push({ kind: "error", title: r.error });
      push({ kind: "success", title: `🚀 "${plan.title}" is live! Fans can now see ${enabled.filter(Boolean).length} new quests.` });
      router.push("/dashboard/campaigns");
      router.refresh();
    });

  const updateQuest = (i: number, patch: Partial<CampaignPlan["quests"][number]>) =>
    setPlan((p) => (p ? { ...p, quests: p.quests.map((q, j) => (j === i ? { ...q, ...patch } : q)) } : p));

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/25 blur-3xl" />
        <div className="relative">
          <label className="text-sm font-semibold">Describe what you want to achieve</label>
          <Textarea
            rows={4}
            className="mt-2 text-base"
            placeholder="e.g. I'm releasing a new summer song next Friday. I want to increase engagement and get fans creating promo content…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((e, i) => (
              <button key={i} onClick={() => setPrompt(e)} className="rounded-full border border-border px-3 py-1 text-xs text-muted hover:border-primary/60 hover:text-foreground cursor-pointer">
                {["🌞 Summer single", "🎟️ Tour announce", "💿 Album launch"][i]}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-xs text-muted">AI drafts it. You review, edit and decide what goes live.</p>
            <Button size="lg" onClick={generate} disabled={pending || prompt.trim().length < 15}>
              {pending ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} />} {result ? "Regenerate" : "Generate campaign"}
            </Button>
          </div>
        </div>
      </Card>

      {pending && (
        <Card className="space-y-3">
          {STEPS.map((s, i) => (
            <div key={s} className={cn("flex items-center gap-3 text-sm transition", i > step && "opacity-30")}>
              {i < step ? <Check size={16} className="text-green-400" /> : i === step ? <Loader2 size={16} className="animate-spin text-purple-300" /> : <div className="h-4 w-4 rounded-full border border-border" />}
              {s}
            </div>
          ))}
        </Card>
      )}

      {plan && result && !pending && (
        <div className="animate-in space-y-5">
          <Card className="glow p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AiBadge source={result.source} model={result.model} />
              <Badge>{plan.durationDays} days</Badge>
            </div>
            <Input className="font-display mt-4 h-auto border-transparent bg-transparent px-0 text-3xl font-bold focus:border-primary" value={plan.title} onChange={(e) => setPlan({ ...plan, title: e.target.value })} />
            <Textarea rows={2} className="mt-1 border-transparent bg-transparent px-0 text-muted focus:border-primary" value={plan.description} onChange={(e) => setPlan({ ...plan, description: e.target.value })} />
            <div className="mt-3 rounded-xl bg-black/30 p-3 text-sm"><span className="mr-2 text-xs font-semibold uppercase text-pink-300"><Megaphone size={12} className="inline" /> Announcement</span>{plan.announcement}</div>
          </Card>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Personalized fan quests</h3>
              <span className="text-xs text-muted">{enabled.filter(Boolean).length} of {plan.quests.length} selected</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {plan.quests.map((q, i) => {
                const Icon = SEG_ICON[q.segment];
                return (
                  <Card key={i} className={cn("p-4 transition", !enabled[i] && "opacity-40")}>
                    <div className="flex items-center justify-between">
                      <Badge tone="primary"><Icon size={11} />{SEG_LABEL[q.segment]}</Badge>
                      <button onClick={() => setEnabled((e) => e.map((v, j) => (j === i ? !v : v)))} className={cn("flex h-6 w-11 items-center rounded-full px-0.5 transition cursor-pointer", enabled[i] ? "bg-primary" : "bg-white/10")}>
                        <span className={cn("h-5 w-5 rounded-full bg-white transition", enabled[i] && "translate-x-5")} />
                      </button>
                    </div>
                    <Input className="mt-2 h-8 border-transparent bg-transparent px-0 font-bold focus:border-primary" value={q.title} onChange={(e) => updateQuest(i, { title: e.target.value })} />
                    <p className="text-sm text-muted">{q.description}</p>
                    {q.kind === "quiz" && q.question && (
                      <div className="mt-2 rounded-lg bg-black/30 p-2 text-xs">
                        <div className="font-semibold">Q: {q.question}</div>
                        <div className="mt-1 flex flex-wrap gap-1">{q.options?.map((o, j) => <span key={j} className={cn("rounded px-1.5 py-0.5", j === q.answerIndex ? "bg-green-500/20 text-green-300" : "bg-white/5")}>{o}</span>)}</div>
                      </div>
                    )}
                    <div className="mt-2 flex items-center gap-3 text-xs font-bold">
                      <Badge>{q.kind}</Badge><Badge>{q.cadence}</Badge>
                      <span className="flex items-center gap-1 text-purple-300"><Zap size={12} />{q.xp}</span>
                      <span className="flex items-center gap-1 text-amber-300"><Coins size={12} />{q.coins}</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2 text-sm font-bold"><Sparkles size={16} className="text-pink-300" />Creative challenge</div>
              <div className="font-display mt-2 font-bold">{plan.creativeChallenge.title}</div>
              <p className="text-sm text-muted">{plan.creativeChallenge.description}</p>
            </Card>
            <Card className="border-accent/40">
              <div className="flex items-center gap-2 text-sm font-bold"><Lock size={16} className="text-pink-300" />Community unlock</div>
              <div className="font-display mt-2 font-bold">{plan.communityUnlock.title}</div>
              <p className="text-sm text-muted">Goal: {plan.communityUnlock.goal.toLocaleString()} pts → {plan.communityUnlock.rewardTitle}</p>
              <p className="text-xs text-muted">{plan.communityUnlock.rewardPreview}</p>
            </Card>
            <Card>
              <div className="flex items-center gap-2 text-sm font-bold"><Gift size={16} className="text-amber-300" />Suggested rewards</div>
              <div className="mt-2 space-y-2">
                {plan.suggestedRewards.map((r) => (
                  <div key={r.name} className="flex justify-between text-sm"><span>{r.name}</span><span className="flex items-center gap-1 font-bold text-amber-200"><Coins size={13} />{r.cost}</span></div>
                ))}
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-2 text-sm font-bold"><Flag size={16} className="text-purple-300" />Milestones</div>
              <div className="mt-2 space-y-2">
                {plan.milestones.map((m) => <div key={m.label} className="flex justify-between text-sm"><span>{m.label}</span><span className="text-muted">{m.metric}</span></div>)}
              </div>
            </Card>
          </div>

          <div className="sticky bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-[#140b22]/95 p-4 backdrop-blur-xl">
            <div className="text-sm"><b>Ready to go live?</b> <span className="text-muted">Quests, unlock, rewards and an announcement post will be published to your community.</span></div>
            <Button size="lg" onClick={publish} disabled={publishing || !enabled.some(Boolean)}>
              {publishing ? <Loader2 className="animate-spin" size={18} /> : <Rocket size={18} />} Publish campaign
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Submissions ----------

export function SubmissionActions({ id, status }: { id: string; status: string }) {
  const { run, pending } = useAction();
  return (
    <div className="flex gap-1.5">
      <Button size="sm" variant={status === "featured" ? "primary" : "secondary"} disabled={pending} onClick={() => run(() => reviewSubmissionAction(id, "featured"), { success: "Featured! Fan earned +150 XP and +100 FanCoins." })}><Star size={13} />Feature</Button>
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => reviewSubmissionAction(id, "accepted"), { success: "Accepted" })}><Check size={13} /></Button>
      <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => reviewSubmissionAction(id, "declined"), { success: "Declined" })}><X size={13} /></Button>
    </div>
  );
}

export function GenerateInsightsButton({ hasInsights }: { hasInsights: boolean }) {
  const { run, pending } = useAction();
  return (
    <Button onClick={() => run(() => generateInsightsAction(), { success: (d) => (d.source === "ai" ? `Fresh insights generated by ${d.model}` : "Insights generated (mock AI)") })} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />} {pending ? "Analyzing community…" : hasInsights ? "Refresh AI insights" : "Generate AI insights"}
    </Button>
  );
}

// ---------- Composer ----------

export function Composer() {
  const { run, pending } = useAction();
  const [tab, setTab] = React.useState<"post" | "poll">("post");
  const [body, setBody] = React.useState("");
  const [exclusive, setExclusive] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [opts, setOpts] = React.useState(["", ""]);
  return (
    <Card>
      <div className="mb-3 flex gap-2">
        <button onClick={() => setTab("post")} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold cursor-pointer", tab === "post" ? "bg-primary/20" : "text-muted")}><Megaphone size={14} />Post</button>
        <button onClick={() => setTab("poll")} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold cursor-pointer", tab === "poll" ? "bg-primary/20" : "text-muted")}><Vote size={14} />Poll</button>
      </div>
      {tab === "post" ? (
        <>
          <Textarea rows={3} placeholder="Share an announcement or exclusive moment…" value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="mt-3 flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={exclusive} onChange={(e) => setExclusive(e.target.checked)} />Exclusive (True Fan+)</label>
            <Button size="sm" disabled={pending} onClick={() => run(() => createPostAction(body, exclusive ? "exclusive" : "announcement"), { success: "Posted to your community", onSuccess: () => setBody("") })}>Publish</Button>
          </div>
        </>
      ) : (
        <>
          <Input placeholder="Ask your fans…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="mt-2 space-y-2">
            {opts.map((o, i) => <Input key={i} placeholder={`Option ${i + 1}`} value={o} onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))} />)}
          </div>
          <div className="mt-3 flex items-center justify-between">
            {opts.length < 5 ? <Button size="sm" variant="ghost" onClick={() => setOpts([...opts, ""])}><Plus size={14} />Option</Button> : <span />}
            <Button size="sm" disabled={pending} onClick={() => run(() => createPollAction(q, opts), { success: "Poll is live", onSuccess: () => { setQ(""); setOpts(["", ""]); } })}>Create poll</Button>
          </div>
        </>
      )}
    </Card>
  );
}

export function RewardForm() {
  const { run, pending } = useAction();
  const [f, setF] = React.useState({ name: "", description: "", cost: 300, stock: 50, minLevel: 1, category: "digital" });
  return (
    <Card>
      <div className="font-display mb-3 font-bold">Create a reward</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input placeholder="Reward name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="h-10 rounded-xl border border-border bg-black/30 px-3 text-sm">
          {["digital", "early-access", "merch", "tickets", "meet", "backstage"].map((c) => <option key={c}>{c}</option>)}
        </select>
        <Textarea rows={2} className="sm:col-span-2" placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <label className="text-xs text-muted">Cost (FanCoins)<Input type="number" value={f.cost} onChange={(e) => setF({ ...f, cost: Number(e.target.value) })} /></label>
        <label className="text-xs text-muted">Stock<Input type="number" value={f.stock} onChange={(e) => setF({ ...f, stock: Number(e.target.value) })} /></label>
        <label className="text-xs text-muted">Min level (1-5)<Input type="number" min={1} max={5} value={f.minLevel} onChange={(e) => setF({ ...f, minLevel: Number(e.target.value) })} /></label>
      </div>
      <div className="mt-3 flex justify-end">
        <Button disabled={pending} onClick={() => run(() => createRewardAction(f), { success: "Reward added to marketplace", onSuccess: () => setF({ ...f, name: "", description: "" }) })}>Add reward</Button>
      </div>
    </Card>
  );
}
