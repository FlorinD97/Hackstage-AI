// Core domain types. These mirror the relational schema in supabase/schema.sql.

export type Role = "fan" | "artist";
export type Segment = "all" | "music" | "creative" | "new" | "loyal";
export type QuestKind = "quiz" | "action" | "create" | "social";
export type QuestCadence = "daily" | "weekly" | "campaign";
export type AiSource = "ai" | "mock";

export interface User {
  id: string;
  name: string;
  handle: string;
  role: Role;
  avatarHue: number;
  artistId?: string; // for artist accounts
  createdAt: string;
}

export interface FanProfile {
  userId: string;
  segment: Exclude<Segment, "all">;
  interests: string[];
  bio: string;
  streakDays: number;
}

export interface Artist {
  id: string;
  slug: string;
  name: string;
  genre: string;
  bio: string;
  hue: number; // used for generated artwork
  hue2: number;
  monthlyListeners: number;
  verified: boolean;
}

export interface Membership {
  userId: string;
  artistId: string;
  joinedAt: string;
}

export interface Campaign {
  id: string;
  artistId: string;
  title: string;
  description: string;
  prompt: string;
  status: "draft" | "published" | "ended";
  durationDays: number;
  startsAt: string;
  endsAt: string;
  milestones: { label: string; target: number; metric: string }[];
  suggestedRewards: { name: string; cost: number; description: string }[];
  source: AiSource;
  model?: string;
  plan?: import("./ai/schemas").CampaignPlan;
  createdAt: string;
}

export interface Quest {
  id: string;
  artistId: string;
  campaignId?: string;
  title: string;
  description: string;
  kind: QuestKind;
  cadence: QuestCadence;
  segment: Segment;
  xp: number;
  coins: number;
  // quiz-only
  question?: string;
  options?: string[];
  answerIndex?: number;
  active: boolean;
}

export interface QuestCompletion {
  id: string;
  questId: string;
  userId: string;
  periodKey: string; // "campaign" or yyyy-mm-dd / yyyy-Www for repeatables
  createdAt: string;
}

export interface Ledger {
  id: string;
  userId: string;
  artistId?: string;
  amount: number;
  reason: string;
  refType: string;
  refId: string;
  createdAt: string;
}

export interface Reward {
  id: string;
  artistId: string;
  name: string;
  description: string;
  cost: number;
  stock: number;
  minLevel: number;
  category: "digital" | "early-access" | "merch" | "tickets" | "meet" | "backstage";
}

export interface Redemption {
  id: string;
  rewardId: string;
  userId: string;
  code: string;
  createdAt: string;
}

export interface Challenge {
  id: string;
  artistId: string;
  campaignId?: string;
  title: string;
  description: string;
  goal: number;
  rewardTitle: string;
  rewardPreview: string;
  endsAt: string;
  unlockedAt?: string;
}

export interface Contribution {
  id: string;
  challengeId: string;
  userId: string;
  amount: number;
  source: "coins" | "quest";
  createdAt: string;
}

export interface Post {
  id: string;
  artistId: string;
  body: string;
  kind: "announcement" | "exclusive" | "campaign";
  exclusiveMinLevel?: number;
  likes: string[]; // userIds
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  body: string;
  createdAt: string;
}

export interface Poll {
  id: string;
  artistId: string;
  question: string;
  options: string[];
  closesAt: string;
}

export interface Vote {
  id: string;
  pollId: string;
  userId: string;
  optionIndex: number;
}

export interface Submission {
  id: string;
  artistId: string;
  campaignId?: string;
  userId: string;
  kind: "music-video-idea" | "promo-concept" | "artwork" | "lyric";
  title: string;
  body: string;
  imageHue?: number;
  status: "pending" | "featured" | "accepted" | "declined";
  createdAt: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string; // lucide icon name
}

export interface UserAchievement {
  userId: string;
  achievementId: string;
  createdAt: string;
}

export interface InsightsCache {
  artistId: string;
  source: AiSource;
  model?: string;
  generatedAt: string;
  data: import("./ai/schemas").CommunityInsights;
}

export interface DB {
  users: User[];
  fanProfiles: FanProfile[];
  artists: Artist[];
  memberships: Membership[];
  campaigns: Campaign[];
  quests: Quest[];
  questCompletions: QuestCompletion[];
  xpTransactions: Ledger[];
  coinTransactions: Ledger[];
  rewards: Reward[];
  redemptions: Redemption[];
  challenges: Challenge[];
  contributions: Contribution[];
  posts: Post[];
  comments: Comment[];
  polls: Poll[];
  votes: Vote[];
  submissions: Submission[];
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  insights: InsightsCache[];
}
