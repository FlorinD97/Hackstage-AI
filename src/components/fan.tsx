"use client";

import * as React from "react";
import { Check, Coins, Zap, Heart, MessageCircle, Lock, LockOpen, Users, Send, Target, Brain, Palette, Compass, Crown, Gift, Sparkles, Loader2 } from "lucide-react";
import { Badge, Button, Card, Progress, Textarea, Input, Avatar, cn } from "./ui";
import { useAction } from "./toast";
import {
  completeQuestAction, contributeAction, submitIdeaAction, voteAction, likeAction, commentAction, followAction, redeemAction,
} from "@/app/actions";

// ---------- Quests ----------

export interface QuestView {
  id: string;
  title: string;
  description: string;
  kind: "quiz" | "action" | "create" | "social";
  cadence: "daily" | "weekly" | "campaign";
  segment: "all" | "music" | "creative" | "new" | "loyal";
  xp: number;
  coins: number;
  question?: string;
  options?: string[];
  done: boolean;
  forYou: boolean;
  campaignTitle?: string;
  artistName: string;
}

const SEG_ICON = { music: Brain, creative: Palette, new: Compass, loyal: Crown, all: Target };
const SEG_WHY = {
  music: "Picked for you: you love the music itself",
  creative: "Picked for you: you're a creator",
  new: "Picked for you: you're new here",
  loyal: "Picked for you: you've been here from the start",
  all: "",
};

export function QuestCard({ q, compact }: { q: QuestView; compact?: boolean }) {
  const { run, pending } = useAction();
  const [answer, setAnswer] = React.useState<number | null>(null);
  const [text, setText] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const Icon = SEG_ICON[q.segment];

  const submit = () =>
    run(() => completeQuestAction(q.id, { answerIndex: answer ?? undefined, text }), { onSuccess: () => setOpen(false) });

  return (
    <Card className={cn("relative overflow-hidden transition", q.done ? "opacity-60" : "hover:border-primary/50", q.forYou && !q.done && "border-primary/40")}>
      {q.forYou && !q.done && <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary to-accent" />}
      <div className="flex items-start gap-3">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", q.done ? "bg-success/20 text-green-300" : "bg-primary/15 text-purple-300")}>
          {q.done ? <Check size={20} /> : <Icon size={20} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {q.campaignTitle && <Badge tone="accent">{q.campaignTitle}</Badge>}
            <Badge>{q.cadence}</Badge>
            {q.kind === "quiz" && <Badge>quiz</Badge>}
          </div>
          <div className="font-display mt-1.5 font-bold">{q.title}</div>
          {!compact && <p className="mt-0.5 text-sm text-muted">{q.description}</p>}
          {q.forYou && !q.done && <div className="mt-1.5 flex items-center gap-1 text-xs text-pink-300"><Sparkles size={12} /> {SEG_WHY[q.segment]}</div>}
          <div className="mt-2.5 flex items-center gap-3 text-xs font-bold">
            <span className="flex items-center gap-1 text-purple-300"><Zap size={13} />{q.xp} XP</span>
            <span className="flex items-center gap-1 text-amber-300"><Coins size={13} />{q.coins}</span>
          </div>
        </div>
        <div className="shrink-0">
          {q.done ? (
            <Badge tone="success">Done</Badge>
          ) : q.kind === "action" ? (
            <Button size="sm" onClick={submit} disabled={pending}>{pending ? <Loader2 className="animate-spin" size={14} /> : "Complete"}</Button>
          ) : (
            <Button size="sm" variant={open ? "secondary" : "primary"} onClick={() => setOpen((o) => !o)}>{open ? "Close" : "Start"}</Button>
          )}
        </div>
      </div>

      {open && !q.done && (
        <div className="animate-in mt-4 border-t border-border pt-4">
          {q.kind === "quiz" && q.options && (
            <div>
              <div className="mb-3 text-sm font-semibold">{q.question}</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o, i) => (
                  <button key={i} onClick={() => setAnswer(i)} className={cn("rounded-xl border px-3 py-2.5 text-left text-sm transition cursor-pointer", answer === i ? "border-primary bg-primary/20" : "border-border hover:border-primary/50")}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
          )}
          {(q.kind === "create" || q.kind === "social") && (
            <Textarea rows={3} placeholder="Describe your idea, story or creation…" value={text} onChange={(e) => setText(e.target.value)} />
          )}
          <div className="mt-3 flex justify-end">
            <Button size="sm" onClick={submit} disabled={pending || (q.kind === "quiz" && answer === null)}>
              {pending ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />} Submit
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

// ---------- Community unlock ----------

export interface UnlockView {
  id: string;
  title: string;
  description: string;
  goal: number;
  total: number;
  remaining: number;
  pct: number;
  contributors: number;
  mine: number;
  unlocked: boolean;
  rewardTitle: string;
  rewardPreview: string;
  endsAt: string;
  daysLeft: number;
  artistName: string;
  top: { name: string; hue: number; amount: number }[];
}

export function UnlockCard({ c, coins, hero }: { c: UnlockView; coins?: number; hero?: boolean }) {
  const { run, pending } = useAction();
  const [amount, setAmount] = React.useState(100);
  // Animate the bar on mount for a nicer demo.
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    const t = setTimeout(() => setShown(c.pct), 80);
    return () => clearTimeout(t);
  }, [c.pct]);

  return (
    <Card className={cn("relative overflow-hidden", hero && "glow p-6 md:p-8")}>
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={c.unlocked ? "success" : "accent"}>{c.unlocked ? <><LockOpen size={12} /> Unlocked</> : <><Lock size={12} /> Community unlock</>}</Badge>
          {!c.unlocked && <Badge>{c.daysLeft}d left</Badge>}
          <span className="text-xs text-muted">{c.artistName}</span>
        </div>
        <h3 className={cn("font-display mt-3 font-bold", hero ? "text-3xl" : "text-xl")}>{c.title}</h3>
        <p className="mt-1 text-sm text-muted">{c.description}</p>

        <div className="mt-5">
          <div className="mb-2 flex items-end justify-between">
            <div className="font-display text-3xl font-bold">
              {c.total.toLocaleString()}<span className="text-base text-muted"> / {c.goal.toLocaleString()} pts</span>
            </div>
            <div className="text-gradient font-display text-2xl font-bold">{Math.floor(c.pct)}%</div>
          </div>
          <Progress value={shown} className={hero ? "h-5" : "h-3"} shimmer={!c.unlocked} />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/5 p-2"><div className="flex items-center justify-center gap-1 font-bold"><Users size={14} />{c.contributors}</div><div className="text-[11px] text-muted">contributors</div></div>
            <div className="rounded-xl bg-white/5 p-2"><div className="font-bold">{c.remaining.toLocaleString()}</div><div className="text-[11px] text-muted">points to go</div></div>
            <div className="rounded-xl bg-primary/15 p-2"><div className="font-bold text-purple-200">{c.mine.toLocaleString()}</div><div className="text-[11px] text-muted">your share</div></div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-xl border border-dashed border-primary/40 bg-black/30 p-3">
          <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", c.unlocked ? "bg-success/20 text-green-300" : "bg-accent/20 text-pink-300")}>
            {c.unlocked ? <Gift size={22} /> : <Lock size={22} />}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold">{c.rewardTitle}</div>
            <div className={cn("text-xs text-muted", !c.unlocked && "blur-[2px] select-none")}>{c.rewardPreview}</div>
          </div>
        </div>

        {coins !== undefined && !c.unlocked && (
          <div className="mt-5">
            <div className="mb-2 text-xs text-muted">Contribute FanCoins (you have {coins.toLocaleString()}). Completing quests also adds points automatically.</div>
            <div className="flex flex-wrap items-center gap-2">
              {[50, 100, 250].map((a) => (
                <button key={a} onClick={() => setAmount(a)} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold cursor-pointer", amount === a ? "border-accent bg-accent/20" : "border-border")}>{a}</button>
              ))}
              <Button onClick={() => run(() => contributeAction(c.id, amount))} disabled={pending || coins < amount} className="ml-auto">
                {pending ? <Loader2 className="animate-spin" size={16} /> : <Coins size={16} />} Contribute {amount}
              </Button>
            </div>
          </div>
        )}

        {hero && c.top.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Top contributors</div>
            <div className="flex flex-wrap gap-2">
              {c.top.map((t) => (
                <div key={t.name} className="flex items-center gap-2 rounded-full bg-white/5 py-1 pl-1 pr-3 text-xs">
                  <Avatar name={t.name} hue={t.hue} size={22} />
                  {t.name.split(" ")[0]} <span className="text-muted">{t.amount}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

// ---------- Submission ----------

export function SubmitIdeaForm({ artistId, artistName, campaignId, campaignTitle }: { artistId: string; artistName: string; campaignId?: string; campaignTitle?: string }) {
  const { run, pending } = useAction();
  const [kind, setKind] = React.useState("music-video-idea");
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  return (
    <Card>
      <div className="flex items-center gap-2">
        <Palette size={18} className="text-pink-300" />
        <div className="font-display font-bold">Pitch an idea to {artistName}</div>
      </div>
      <p className="mt-1 text-sm text-muted">{campaignTitle ? `For "${campaignTitle}". ` : ""}Featured ideas earn +150 XP and +100 FanCoins.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {[
          ["music-video-idea", "Music video scene"],
          ["promo-concept", "Promo concept"],
          ["artwork", "Artwork"],
          ["lyric", "Lyric idea"],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer", kind === k ? "border-primary bg-primary/20" : "border-border text-muted")}>{l}</button>
        ))}
      </div>
      <Input className="mt-3" placeholder="Give it a title, e.g. 'Neon pool party at dusk'" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Textarea className="mt-2" rows={3} placeholder="Describe the scene, mood, location…" value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="mt-3 flex justify-end">
        <Button
          disabled={pending}
          onClick={() =>
            run(() => submitIdeaAction({ artistId, campaignId, kind, title, body }), {
              onSuccess: () => {
                setTitle("");
                setBody("");
              },
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />} Send idea
        </Button>
      </div>
    </Card>
  );
}

// ---------- Poll ----------

export function PollCard({ poll }: { poll: { id: string; question: string; options: string[]; counts: number[]; myVote: number | null; artistName: string } }) {
  const { run, pending } = useAction();
  const total = poll.counts.reduce((a, b) => a + b, 0);
  const voted = poll.myVote !== null;
  return (
    <Card>
      <Badge tone="primary">Community decision</Badge>
      <div className="font-display mt-2 font-bold">{poll.question}</div>
      <div className="mt-3 space-y-2">
        {poll.options.map((o, i) => {
          const pct = total ? Math.round((poll.counts[i] / total) * 100) : 0;
          return (
            <button
              key={i}
              disabled={voted || pending}
              onClick={() => run(() => voteAction(poll.id, i))}
              className={cn("relative w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left text-sm transition", voted ? "cursor-default" : "hover:border-primary cursor-pointer", poll.myVote === i ? "border-primary" : "border-border")}
            >
              {voted && <div className="absolute inset-y-0 left-0 bg-primary/20 transition-[width] duration-700" style={{ width: `${pct}%` }} />}
              <span className="relative flex justify-between">
                <span>{o} {poll.myVote === i && "✓"}</span>
                {voted && <span className="font-bold">{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 text-xs text-muted">{total} votes{!voted && " · vote for +15 XP"}</div>
    </Card>
  );
}

// ---------- Posts ----------

export interface PostView {
  id: string;
  artistName: string;
  artistHue: number;
  kind: "announcement" | "exclusive" | "campaign";
  body: string;
  locked: boolean;
  likes: number;
  liked: boolean;
  ago: string;
  comments: { id: string; name: string; hue: number; body: string }[];
}

export function PostCard({ p }: { p: PostView }) {
  const { run } = useAction();
  const [comment, setComment] = React.useState("");
  const [showAll, setShowAll] = React.useState(false);
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar name={p.artistName} hue={p.artistHue} size={38} />
        <div className="flex-1">
          <div className="text-sm font-bold">{p.artistName}</div>
          <div className="text-xs text-muted">{p.ago}</div>
        </div>
        {p.kind === "exclusive" && <Badge tone="accent">Exclusive</Badge>}
        {p.kind === "campaign" && <Badge tone="primary">Campaign</Badge>}
      </div>
      {p.locked ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-border bg-black/30 p-4 text-sm text-muted">
          <Lock size={18} /> Exclusive for True Fans (level 3+). Complete quests to unlock.
        </div>
      ) : (
        <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{p.body}</p>
      )}
      <div className="mt-3 flex items-center gap-4 text-sm text-muted">
        <button onClick={() => run(() => likeAction(p.id), { silent: true })} className={cn("flex items-center gap-1.5 cursor-pointer", p.liked && "text-pink-400")}>
          <Heart size={16} fill={p.liked ? "currentColor" : "none"} /> {p.likes}
        </button>
        <span className="flex items-center gap-1.5"><MessageCircle size={16} /> {p.comments.length}</span>
      </div>
      {!p.locked && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          {(showAll ? p.comments : p.comments.slice(-2)).map((c) => (
            <div key={c.id} className="flex gap-2 text-sm">
              <Avatar name={c.name} hue={c.hue} size={24} />
              <div><span className="font-semibold">{c.name.split(" ")[0]}</span> <span className="text-muted">{c.body}</span></div>
            </div>
          ))}
          {p.comments.length > 2 && !showAll && <button className="text-xs text-muted hover:text-foreground cursor-pointer" onClick={() => setShowAll(true)}>View all {p.comments.length} comments</button>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => commentAction(p.id, comment), { silent: true, onSuccess: () => setComment("") });
            }}
            className="flex gap-2"
          >
            <Input placeholder="Add a comment…" value={comment} onChange={(e) => setComment(e.target.value)} className="h-9" />
            <Button size="sm" variant="secondary" type="submit"><Send size={14} /></Button>
          </form>
        </div>
      )}
    </Card>
  );
}

export function FollowButton({ artistId, following }: { artistId: string; following: boolean }) {
  const { run, pending } = useAction();
  return (
    <Button variant={following ? "secondary" : "primary"} disabled={pending} onClick={() => run(() => followAction(artistId), { success: following ? "Left community" : "Welcome to the community! 💜" })}>
      {following ? <><Check size={16} /> Joined</> : "Join community"}
    </Button>
  );
}

export function RedeemButton({ rewardId, disabled, label }: { rewardId: string; disabled?: boolean; label: string }) {
  const { run, pending } = useAction();
  return (
    <Button size="sm" disabled={disabled || pending} onClick={() => run(() => redeemAction(rewardId))}>
      {pending ? <Loader2 className="animate-spin" size={14} /> : <Gift size={14} />} {label}
    </Button>
  );
}
