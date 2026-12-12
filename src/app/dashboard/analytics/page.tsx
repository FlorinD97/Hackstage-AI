import { TrendingUp, Minus, TrendingDown, Lightbulb, Target, Layers } from "lucide-react";
import { getDb } from "@/lib/db";
import { requireArtist } from "@/lib/session";
import { AiBadge, Badge, Card, SectionTitle, cn, timeAgo } from "@/components/ui";
import { HBars } from "@/components/charts";
import { GenerateInsightsButton } from "@/components/artist";

export default async function Analytics() {
  const { artist } = await requireArtist();
  const db = getDb();
  const cache = db.insights.find((i) => i.artistId === artist.id);
  const subs = db.submissions.filter((s) => s.artistId === artist.id);
  const postIds = new Set(db.posts.filter((p) => p.artistId === artist.id).map((p) => p.id));
  const commentCount = db.comments.filter((c) => postIds.has(c.postId)).length;
  const d = cache?.data;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Community insights</h1>
          <p className="mt-1 text-muted">AI analysis of {commentCount} comments and {subs.length} fan submissions. Recommendations only: you make the final call.</p>
        </div>
        <GenerateInsightsButton hasInsights={!!d} />
      </div>

      {!d && (
        <Card className="py-14 text-center">
          <Lightbulb className="mx-auto text-pink-300" size={32} />
          <div className="font-display mt-3 text-lg font-bold">No insights yet</div>
          <p className="mt-1 text-sm text-muted">Generate an analysis of what your fans are saying and creating.</p>
        </Card>
      )}

      {d && cache && (
        <>
          <Card className="glow">
            <div className="flex flex-wrap items-center gap-2"><AiBadge source={cache.source} model={cache.model} /><span className="text-xs text-muted">Generated {timeAgo(cache.generatedAt)}</span></div>
            <p className="mt-3 text-lg leading-relaxed">{d.summary}</p>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <SectionTitle>Sentiment</SectionTitle>
              <div className="flex h-8 w-full overflow-hidden rounded-full">
                <div className="flex items-center justify-center bg-green-500/80 text-xs font-bold text-black" style={{ width: `${d.sentiment.positive}%` }}>{d.sentiment.positive > 8 && `${d.sentiment.positive}%`}</div>
                <div className="ml-0.5 flex items-center justify-center bg-zinc-500/70 text-xs font-bold" style={{ width: `${d.sentiment.neutral}%` }}>{d.sentiment.neutral > 8 && `${d.sentiment.neutral}%`}</div>
                <div className="ml-0.5 flex items-center justify-center bg-red-500/80 text-xs font-bold" style={{ width: `${d.sentiment.negative}%` }}>{d.sentiment.negative > 8 && `${d.sentiment.negative}%`}</div>
              </div>
              <div className="mt-3 flex gap-4 text-xs text-muted">
                <span>■ <span className="text-green-300">Positive</span> {d.sentiment.positive}%</span>
                <span>■ Neutral {d.sentiment.neutral}%</span>
                <span>■ <span className="text-red-300">Negative</span> {d.sentiment.negative}%</span>
              </div>
            </Card>
            <Card>
              <SectionTitle>Emerging topics</SectionTitle>
              <HBars data={d.topics.map((t) => ({ name: t.topic, value: t.mentions }))} />
              <div className="mt-2 flex flex-wrap gap-2">
                {d.topics.map((t) => (
                  <span key={t.topic} className="flex items-center gap-1 text-[11px] text-muted">
                    {t.trend === "up" ? <TrendingUp size={12} className="text-green-300" /> : t.trend === "down" ? <TrendingDown size={12} className="text-red-300" /> : <Minus size={12} />}{t.topic}
                  </span>
                ))}
              </div>
            </Card>
          </div>

          <section>
            <SectionTitle><span className="flex items-center gap-2"><Layers size={18} className="text-purple-300" />Idea clusters</span></SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              {d.ideaClusters.map((c) => (
                <Card key={c.theme}>
                  <div className="flex items-center justify-between"><div className="font-display font-bold">{c.theme}</div><Badge tone="primary">{c.submissionIds.length} ideas</Badge></div>
                  <p className="mt-1 text-sm text-muted">{c.description}</p>
                  <div className="mt-3 space-y-1.5">
                    {c.submissionIds.slice(0, 4).map((id) => {
                      const s = subs.find((x) => x.id === id);
                      if (!s) return null;
                      const u = db.users.find((x) => x.id === s.userId);
                      return <div key={id} className="rounded-lg bg-white/5 px-3 py-1.5 text-xs"><span className="font-semibold">{s.title}</span> <span className="text-muted">· {u?.name}</span></div>;
                    })}
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <section>
              <SectionTitle><span className="flex items-center gap-2"><Target size={18} className="text-pink-300" />Recommended actions</span></SectionTitle>
              <div className="space-y-3">
                {d.recommendations.map((r) => (
                  <Card key={r.title} className="flex gap-3">
                    <Badge tone={r.impact === "high" ? "accent" : r.impact === "medium" ? "primary" : "default"} className="h-fit">{r.impact}</Badge>
                    <div><div className="font-semibold">{r.title}</div><p className="text-sm text-muted">{r.detail}</p></div>
                  </Card>
                ))}
              </div>
            </section>
            <Card className="h-fit">
              <SectionTitle>Engagement opportunities</SectionTitle>
              <ul className="space-y-3">
                {d.opportunities.map((o, i) => <li key={i} className={cn("flex gap-2 text-sm")}><Lightbulb size={16} className="mt-0.5 shrink-0 text-amber-300" />{o}</li>)}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
