import { z } from "zod";

// Structured outputs the LLM must return. Shared by the real provider and the mock.

export const GeneratedQuestSchema = z.object({
  title: z.string(),
  description: z.string(),
  kind: z.enum(["quiz", "action", "create", "social"]),
  cadence: z.enum(["daily", "weekly", "campaign"]),
  segment: z.enum(["all", "music", "creative", "new", "loyal"]),
  xp: z.number().int(),
  coins: z.number().int(),
  question: z.string().nullable(),
  options: z.array(z.string()).nullable(),
  answerIndex: z.number().int().nullable(),
});

export const CampaignPlanSchema = z.object({
  title: z.string(),
  description: z.string(),
  durationDays: z.number().int(),
  quests: z.array(GeneratedQuestSchema),
  creativeChallenge: z.object({
    title: z.string(),
    description: z.string(),
  }),
  communityUnlock: z.object({
    title: z.string(),
    goal: z.number().int(),
    rewardTitle: z.string(),
    rewardPreview: z.string(),
  }),
  suggestedRewards: z.array(
    z.object({ name: z.string(), cost: z.number().int(), description: z.string() }),
  ),
  milestones: z.array(
    z.object({ label: z.string(), target: z.number().int(), metric: z.string() }),
  ),
  announcement: z.string(),
});

export type CampaignPlan = z.infer<typeof CampaignPlanSchema>;
export type GeneratedQuest = z.infer<typeof GeneratedQuestSchema>;

export const CommunityInsightsSchema = z.object({
  summary: z.string(),
  sentiment: z.object({
    positive: z.number().int(),
    neutral: z.number().int(),
    negative: z.number().int(),
  }),
  topics: z.array(z.object({ topic: z.string(), mentions: z.number().int(), trend: z.enum(["up", "steady", "down"]) })),
  ideaClusters: z.array(
    z.object({ theme: z.string(), description: z.string(), submissionIds: z.array(z.string()) }),
  ),
  recommendations: z.array(z.object({ title: z.string(), detail: z.string(), impact: z.enum(["high", "medium", "low"]) })),
  opportunities: z.array(z.string()),
});

export type CommunityInsights = z.infer<typeof CommunityInsightsSchema>;
