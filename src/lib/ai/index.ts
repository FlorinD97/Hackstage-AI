import "server-only";
import { structured, aiEnabled, aiModel, aiProviderLabel } from "./provider";
import { mockCampaign, mockInsights } from "./mock";
import { CampaignPlanSchema, CommunityInsightsSchema, type CampaignPlan, type CommunityInsights } from "./schemas";
import type { AiSource } from "../types";

export interface AiResult<T> {
  source: AiSource;
  model: string;
  data: T;
}

export function aiStatus() {
  return { enabled: aiEnabled(), model: aiModel(), provider: aiProviderLabel() };
}

const CAMPAIGN_SYSTEM = `You are FanStage's campaign strategist for music artists. You turn an artist's plain-language goal into a structured fan engagement campaign.
Rules:
- The artist keeps creative control: you propose, they approve.
- Write quests for these fan segments: "music" (music enthusiasts: quizzes, lyric/production trivia), "creative" (content creation challenges), "new" (artist discovery missions), "loyal" (exclusive community challenges), and "all".
- Produce 5 to 7 quests and include at least one quest for each of the four segments, at least one quiz, and one daily quest.
- Quiz quests need a question, exactly 4 options and answerIndex (0-3). Non-quiz quests set question, options and answerIndex to null.
- XP between 10 and 150, FanCoins between 5 and 60, scaled with effort.
- Community unlock goal between 3000 and 15000 points.
- 3 suggested rewards (FanCoin cost 100-3000) and 3 milestones.
- Keep copy short, energetic and specific to the artist and song. No external platform APIs are available; quests are completed inside FanStage.`;

export async function generateCampaign(prompt: string, artist: { name: string; genre: string; bio: string }): Promise<AiResult<CampaignPlan>> {
  const ai = await structured({
    system: CAMPAIGN_SYSTEM,
    prompt: `Artist: ${artist.name} (${artist.genre}). Bio: ${artist.bio}\n\nArtist's goal:\n${prompt}`,
    schema: CampaignPlanSchema,
    effort: "low",
  });
  if (ai) return { source: "ai", model: aiModel(), data: sanitizeCampaign(ai) };
  return { source: "mock", model: "mock", data: mockCampaign(prompt, artist.name) };
}

function sanitizeCampaign(p: CampaignPlan): CampaignPlan {
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));
  return {
    ...p,
    durationDays: clamp(p.durationDays, 3, 60),
    quests: p.quests.slice(0, 8).map((q) => {
      const isQuiz = q.kind === "quiz" && q.options && q.options.length >= 2 && q.answerIndex !== null && q.answerIndex >= 0 && q.answerIndex < q.options.length;
      return {
        ...q,
        kind: q.kind === "quiz" && !isQuiz ? "action" : q.kind,
        xp: clamp(q.xp, 5, 200),
        coins: clamp(q.coins, 0, 100),
        question: isQuiz ? q.question : null,
        options: isQuiz ? q.options : null,
        answerIndex: isQuiz ? q.answerIndex : null,
      };
    }),
    communityUnlock: { ...p.communityUnlock, goal: clamp(p.communityUnlock.goal, 1000, 50000) },
  };
}

const INSIGHTS_SYSTEM = `You are FanStage's community intelligence analyst. Analyze fan comments and creative submissions for a music artist.
Return: a 2-3 sentence summary, sentiment percentages that sum to 100, up to 5 emerging topics with mention counts, clusters of similar creative ideas (reference submission ids exactly as given), 3 actionable recommendations, and 3 engagement opportunities.
Be concrete and cite what fans actually said. The artist keeps final creative control: recommend, never decide.`;

export async function communityInsights(input: { artistName: string; comments: string[]; submissions: { id: string; title: string; body: string }[] }): Promise<AiResult<CommunityInsights>> {
  const ai = await structured({
    system: INSIGHTS_SYSTEM,
    prompt: `Artist: ${input.artistName}\n\nFan comments:\n${input.comments.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n\nFan submissions:\n${input.submissions.map((s) => `[${s.id}] ${s.title}: ${s.body}`).join("\n")}`,
    schema: CommunityInsightsSchema,
    effort: "low",
  });
  if (ai) {
    const ids = new Set(input.submissions.map((s) => s.id));
    return {
      source: "ai",
      model: aiModel(),
      data: { ...ai, ideaClusters: ai.ideaClusters.map((c) => ({ ...c, submissionIds: c.submissionIds.filter((id) => ids.has(id)) })) },
    };
  }
  return { source: "mock", model: "mock", data: mockInsights(input) };
}
