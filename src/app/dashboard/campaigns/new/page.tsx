import { requireArtist } from "@/lib/session";
import { CampaignGenerator } from "@/components/artist";
import { Badge } from "@/components/ui";
import { Wand2 } from "lucide-react";

export default async function NewCampaign() {
  await requireArtist();
  return (
    <div className="space-y-6">
      <div>
        <Badge tone="primary"><Wand2 size={12} /> AI Campaign Generator</Badge>
        <h1 className="font-display mt-2 text-3xl font-bold">What are you working on?</h1>
        <p className="mt-1 text-muted">Describe your release or goal in plain language. FanStage drafts a full campaign: quests for every fan segment, a creative challenge, a community unlock, rewards and milestones.</p>
      </div>
      <CampaignGenerator />
    </div>
  );
}
