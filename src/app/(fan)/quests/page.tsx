import { requireFan } from "@/lib/session";
import { fanStats, segmentLabel } from "@/lib/game";
import { questViews } from "@/lib/views";
import { Badge, Card, SectionTitle } from "@/components/ui";
import { QuestCard } from "@/components/fan";

export default async function QuestCenter() {
  const user = await requireFan();
  const s = fanStats(user.id);
  const quests = questViews(user.id);
  const groups = [
    { title: "Campaign quests", items: quests.filter((q) => q.campaignTitle) },
    { title: "Daily", items: quests.filter((q) => !q.campaignTitle && q.cadence === "daily") },
    { title: "Weekly & ongoing", items: quests.filter((q) => !q.campaignTitle && q.cadence !== "daily") },
  ];
  const done = quests.filter((q) => q.done).length;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Quest center</h1>
          <p className="mt-1 text-muted">AI-personalized for you as a <b className="text-foreground">{segmentLabel(s.profile!.segment).replace(/s$/, "")}</b>.</p>
        </div>
        <Badge tone="primary">{done}/{quests.length} completed</Badge>
      </div>
      {quests.length === 0 && <Card className="text-sm text-muted">Join an artist community to get quests.</Card>}
      {groups.filter((g) => g.items.length).map((g) => (
        <section key={g.title}>
          <SectionTitle>{g.title}</SectionTitle>
          <div className="grid gap-3 md:grid-cols-2">{g.items.map((q) => <div key={q.id}><QuestCard q={q} /><div className="mt-1 pl-2 text-[11px] text-muted">{q.artistName}</div></div>)}</div>
        </section>
      ))}
    </div>
  );
}
