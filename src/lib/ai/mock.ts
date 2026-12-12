import type { CampaignPlan, CommunityInsights } from "./schemas";

/**
 * Deterministic "mock AI". Used when no API key is configured or the provider fails.
 * It still reacts to the input (keywords, real comment/submission data) so the demo
 * stays meaningful, and every response is labelled as mock in the UI.
 */

function pick<T>(arr: T[], seed: number) {
  return arr[Math.abs(seed) % arr.length];
}
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

export function mockCampaign(prompt: string, artistName: string): CampaignPlan {
  const p = prompt.toLowerCase();
  const h = hash(prompt);
  const theme = p.includes("summer") ? "summer" : p.includes("tour") ? "tour" : p.includes("ballad") || p.includes("acoustic") ? "intimate" : p.includes("album") ? "album" : "release";
  const m = prompt.match(/["“]([^"”]{2,40})["”]|(?:^|\s)'([^']{2,40})'/);
  const quoted = m?.[1] ?? m?.[2];
  const song = quoted ?? { summer: "Summer Static", tour: "Road Lights", intimate: "Quiet Hours", album: "Afterglow Club", release: "New Wave" }[theme];
  const wantsContent = /content|create|video|ugc|promo|tiktok|reel|art/.test(p);
  const durationDays = /next (friday|week)|in a week/.test(p) ? 14 : /month/.test(p) ? 30 : 21;

  const titles = {
    summer: [`${song}: Summer Takeover`, `Heatwave for '${song}'`, `Golden Hour Countdown`],
    tour: [`Road to the Stage`, `${song} Tour Countdown`],
    intimate: [`Closer: The '${song}' Sessions`],
    album: [`Inside '${song}'`, `${song} Listening Club`],
    release: [`Countdown to '${song}'`, `Drop Week: ${song}`],
  }[theme];

  return {
    title: pick(titles, h),
    description: `A ${durationDays}-day campaign that builds hype before '${song}' drops, turns fans into co-creators${wantsContent ? " of promotional content" : ""}, and rewards the most engaged listeners. Quests are tailored to each fan segment so every fan has something to do from day one.`,
    durationDays,
    quests: [
      { title: `Pre-save '${song}'`, description: `Pre-save the single and tell your friends it's coming.`, kind: "action", cadence: "campaign", segment: "all", xp: 40, coins: 20, question: null, options: null, answerIndex: null },
      { title: `${artistName} lyric detective`, description: "Guess the hidden lyric from the teaser clip.", kind: "quiz", cadence: "campaign", segment: "music", xp: 70, coins: 30, question: `In the '${song}' teaser, what does ${artistName} say the night is made of?`, options: ["Neon and salt", "Glass and smoke", "Static and gold", "Rain and roses"], answerIndex: 2 },
      { title: theme === "summer" ? "Design the summer visual" : "Design the cover visual", description: `Pitch a scene or visual for the '${song}' music video. Best ideas get featured by ${artistName}.`, kind: "create", cadence: "campaign", segment: "creative", xp: 100, coins: 45, question: null, options: null, answerIndex: null },
      { title: `Discover ${artistName} in 3 songs`, description: "Listen to the three essential tracks picked for newcomers, then come back for a welcome bonus.", kind: "action", cadence: "campaign", segment: "new", xp: 50, coins: 30, question: null, options: null, answerIndex: null },
      { title: "Your memory with the music", description: `Share a moment when ${artistName}'s music was with you. Selected stories go into the release-day post.`, kind: "create", cadence: "campaign", segment: "loyal", xp: 90, coins: 50, question: null, options: null, answerIndex: null },
      { title: "Daily teaser drop", description: "Watch today's 10-second teaser and keep your streak.", kind: "action", cadence: "daily", segment: "all", xp: 15, coins: 10, question: null, options: null, answerIndex: null },
    ],
    creativeChallenge: {
      title: wantsContent ? `#${song.replace(/\s+/g, "")}Challenge` : "Fan visual contest",
      description: wantsContent
        ? `Fans post short clips using the '${song}' hook. The top 10 entries, voted by the community, appear in the official lyric video.`
        : `Fans submit artwork inspired by '${song}'. The winner's art becomes the official Spotify Canvas.`,
    },
    communityUnlock: {
      title: `Unlock the '${song}' acoustic version`,
      goal: 5000,
      rewardTitle: `Acoustic version of '${song}'`,
      rewardPreview: "Stripped-back recording from the writing session + voice memo",
    },
    suggestedRewards: [
      { name: `'${song}' 24h early listen`, cost: 200, description: "Hear the single a day before everyone else." },
      { name: "Signed lyric card", cost: 450, description: "Hand-signed card with your favourite line." },
      { name: "Video cameo raffle ticket", cost: 900, description: "A chance to appear in the music video." },
    ],
    milestones: [
      { label: "1,000 pre-saves", target: 1000, metric: "pre-saves" },
      { label: "300 fan creations", target: 300, metric: "submissions" },
      { label: "Acoustic version unlocked", target: 5000, metric: "community points" },
    ],
    announcement: `Something ${theme === "summer" ? "warm" : "new"} is coming. '${song}' drops soon, and I want you in it. New quests are live in the community. Let's build this one together. 💜`,
  };
}

const POS = ["love", "iconic", "amazing", "can't wait", "everything", "beautiful", "cry", "best", "hyped", "please", "!!", "💜", "fire"];
const NEG = ["too high", "expensive", "disappoint", "boring", "hate", "worse", "annoying", "unfair", "never"];
const TOPICS: { topic: string; words: string[] }[] = [
  { topic: "Seaside / beach visuals", words: ["sea", "beach", "coast", "seaside", "ocean"] },
  { topic: "Live shows & tour", words: ["live", "tour", "concert", "show", "play it"] },
  { topic: "Neon / retro aesthetic", words: ["neon", "80s", "retro", "led"] },
  { topic: "Analog synth sound", words: ["synth", "analog", "sound"] },
  { topic: "Ticket pricing", words: ["ticket", "price", "afford"] },
  { topic: "Teasers & release hype", words: ["teaser", "countdown", "drop", "release"] },
  { topic: "Dance & short-video challenges", words: ["dance", "challenge", "video", "tiktok"] },
];
const CLUSTERS: { theme: string; description: string; words: string[] }[] = [
  { theme: "Golden-hour & seaside settings", description: "Fans picture the video outdoors at sunset, by the sea or on rooftops.", words: ["sunset", "beach", "sea", "rooftop", "golden", "coast", "seaside"] },
  { theme: "Neon retro night drive", description: "80s-inspired nightscapes, neon reflections and cars.", words: ["neon", "80s", "retro", "drive", "night", "car"] },
  { theme: "Behind-the-scenes authenticity", description: "Show how the song was made: studio, one-take, layer by layer.", words: ["studio", "one-take", "layer", "behind", "session"] },
  { theme: "Fan participation formats", description: "Ideas where fans themselves star: dance challenges, scavenger hunts, wristbands.", words: ["dance", "challenge", "hunt", "qr", "wristband", "scavenger"] },
];

export function mockInsights(input: { comments: string[]; submissions: { id: string; title: string; body: string }[]; artistName: string }): CommunityInsights {
  const texts = [...input.comments, ...input.submissions.map((s) => `${s.title}. ${s.body}`)];
  let positive = 0, negative = 0, neutral = 0;
  for (const t of texts) {
    const l = t.toLowerCase();
    const pos = POS.filter((w) => l.includes(w)).length;
    const neg = NEG.filter((w) => l.includes(w)).length;
    if (neg > pos) negative++;
    else if (pos > 0) positive++;
    else neutral++;
  }
  const total = Math.max(1, positive + negative + neutral);
  const pct = (n: number) => Math.round((n / total) * 100);
  const sentiment = { positive: pct(positive), neutral: pct(neutral), negative: 0 };
  sentiment.negative = Math.max(0, 100 - sentiment.positive - sentiment.neutral);

  const topics = TOPICS.map((t) => ({
    topic: t.topic,
    mentions: texts.filter((x) => t.words.some((w) => x.toLowerCase().includes(w))).length,
    trend: "steady" as const,
  }))
    .filter((t) => t.mentions > 0)
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 5)
    .map((t, i) => ({ ...t, trend: (i < 2 ? "up" : "steady") as "up" | "steady" }));

  const ideaClusters = CLUSTERS.map((c) => ({
    theme: c.theme,
    description: c.description,
    submissionIds: input.submissions.filter((s) => c.words.some((w) => `${s.title} ${s.body}`.toLowerCase().includes(w))).map((s) => s.id),
  })).filter((c) => c.submissionIds.length > 0).sort((a, b) => b.submissionIds.length - a.submissionIds.length);

  const topCluster = ideaClusters[0];
  const pricing = topics.find((t) => t.topic === "Ticket pricing");

  return {
    summary: `Your community is ${sentiment.positive >= 60 ? "highly positive" : "mostly positive"} (${sentiment.positive}% positive across ${texts.length} comments and ideas). ${topCluster ? `The strongest creative direction is "${topCluster.theme}" with ${topCluster.submissionIds.length} related submissions.` : ""} ${pricing ? "A small group raised concerns about ticket pricing." : ""}`.trim(),
    sentiment,
    topics,
    ideaClusters,
    recommendations: [
      topCluster
        ? { title: `Feature the "${topCluster.theme}" ideas`, detail: `Shortlist the ${topCluster.submissionIds.length} matching submissions and let fans vote on the final concept. It turns the video into a shared project.`, impact: "high" as const }
        : { title: "Launch a music video idea call", detail: "Ask fans to pitch scenes for the next video and reward the best ones.", impact: "high" as const },
      { title: "Drop a teaser to convert hype", detail: "Teaser and countdown requests are trending. A 10-second clip tied to a daily quest keeps streaks alive.", impact: "medium" as const },
      pricing
        ? { title: "Address ticket affordability", detail: "Offer a FanCoin-redeemable ticket tier for loyal fans to turn a pain point into loyalty.", impact: "medium" as const }
        : { title: "Reward your top 10 fans publicly", detail: "Shout out leaderboard leaders in your next post to reinforce engagement.", impact: "low" as const },
    ],
    opportunities: [
      `Loyal fans are asking for live moments. A community unlock tied to a livestream would convert well.`,
      `Creative fans submit more when quests reference a specific song. Tie the next creative quest to the upcoming single.`,
      `New fans need onboarding. A 3-song discovery quest raises second-week retention.`,
    ],
  };
}
