import type { DB, Ledger, User, FanProfile, Segment } from "./types";

// Realistic, fully fictional seed data. Any resemblance to real artists is accidental.

const DAY = 86_400_000;

function iso(offsetDays: number, now: number) {
  return new Date(now + offsetDays * DAY).toISOString();
}

// Small deterministic PRNG so the seed is stable between restarts.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const DEMO_FAN_ID = "u_ana";
export const DEMO_ARTIST_USER_ID = "u_nova";
export const DEMO_ARTIST_ID = "a_nova";

export function buildSeed(now = Date.now()): DB {
  const rand = rng(42);

  const artists: DB["artists"] = [
    { id: "a_nova", slug: "nova-lux", name: "Nova Lux", genre: "Synth-pop", bio: "Neon-soaked synth-pop from Bucharest. Third album 'Afterglow Club' out this summer.", hue: 285, hue2: 330, monthlyListeners: 1_840_000, verified: true },
    { id: "a_kairo", slug: "kairo", name: "KAIRO", genre: "Afro-house", bio: "Lagos-born producer blending afro-house grooves with live percussion.", hue: 25, hue2: 350, monthlyListeners: 920_000, verified: true },
    { id: "a_mira", slug: "mira-sol", name: "Mira Sol", genre: "Latin pop", bio: "Sunlit latin pop and bedroom ballads. Writes every song on a nylon guitar first.", hue: 40, hue2: 15, monthlyListeners: 2_310_000, verified: true },
    { id: "a_velvet", slug: "velvet-static", name: "Velvet Static", genre: "Indie rock", bio: "Four friends, one garage, too many fuzz pedals.", hue: 200, hue2: 260, monthlyListeners: 410_000, verified: false },
    { id: "a_atlas", slug: "atlas-bloom", name: "Atlas Bloom", genre: "Folk / Ambient", bio: "Field recordings, cello and quiet stories from the mountains.", hue: 150, hue2: 190, monthlyListeners: 265_000, verified: false },
    { id: "a_zeno", slug: "zeno-drive", name: "Zeno Drive", genre: "Hip-hop", bio: "Late-night bars over jazz samples.", hue: 220, hue2: 300, monthlyListeners: 1_120_000, verified: true },
  ];

  const fanSeeds: { id: string; name: string; handle: string; segment: Exclude<Segment, "all">; interests: string[]; xp: number; coins: number; bio: string }[] = [
    { id: "u_ana", name: "Ana Ruiz", handle: "ana.wav", segment: "creative", interests: ["music videos", "illustration", "synth-pop"], xp: 690, coins: 380, bio: "I draw album covers that don't exist (yet)." },
    { id: "u_dan", name: "Dan Ionescu", handle: "danbeats", segment: "music", interests: ["production", "lyrics", "vinyl"], xp: 1520, coins: 610, bio: "Crate digger. Ask me about B-sides." },
    { id: "u_sam", name: "Sam Okafor", handle: "samdiscovers", segment: "new", interests: ["playlists", "festivals"], xp: 60, coins: 90, bio: "New here, building my summer playlist." },
    { id: "u_lea", name: "Lea Martin", handle: "lea.forever", segment: "loyal", interests: ["concerts", "fan meetups", "merch"], xp: 4380, coins: 1240, bio: "Front row since the first EP." },
  ];
  const extraNames = [
    "Mihai Pop", "Yuki Tanaka", "Chloe Bernard", "Omar Haddad", "Ines Costa", "Luca Romano", "Priya Nair", "Jonas Berg",
    "Sofia Petrova", "Mateo Silva", "Ava Chen", "Noah Fischer", "Zara Ahmed", "Elena Radu", "Kofi Mensah", "Maya Cohen",
    "Tom Novak", "Iris Lund", "Diego Ramos", "Hana Kim",
  ];
  const segs: Exclude<Segment, "all">[] = ["music", "creative", "new", "loyal"];
  extraNames.forEach((name, i) => {
    const segment = segs[i % 4];
    const xp = Math.round(100 + rand() * 3600);
    fanSeeds.push({
      id: `u_f${i}`,
      name,
      handle: name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) + (i + 7),
      segment,
      interests: segment === "creative" ? ["fan art", "edits"] : segment === "music" ? ["lyrics", "theory"] : segment === "loyal" ? ["concerts"] : ["discovery"],
      xp,
      coins: Math.round(xp * (0.15 + rand() * 0.25)),
      bio: "",
    });
  });

  const users: User[] = [
    { id: DEMO_ARTIST_USER_ID, name: "Nova Lux", handle: "novalux", role: "artist", avatarHue: 285, artistId: "a_nova", createdAt: iso(-400, now) },
    { id: "u_kairo", name: "KAIRO", handle: "kairo", role: "artist", avatarHue: 25, artistId: "a_kairo", createdAt: iso(-300, now) },
    ...fanSeeds.map((f, i) => ({ id: f.id, name: f.name, handle: f.handle, role: "fan" as const, avatarHue: (i * 47 + 280) % 360, createdAt: iso(-200 + i, now) })),
  ];

  const fanProfiles: FanProfile[] = fanSeeds.map((f) => ({
    userId: f.id,
    segment: f.segment,
    interests: f.interests,
    bio: f.bio,
    streakDays: f.segment === "loyal" ? 41 : f.segment === "new" ? 1 : Math.round(2 + rand() * 12),
  }));

  // Memberships: everyone follows Nova Lux (demo artist), plus a few others.
  const memberships: DB["memberships"] = [];
  fanSeeds.forEach((f, i) => {
    if (f.id !== "u_sam") memberships.push({ userId: f.id, artistId: "a_nova", joinedAt: iso(-180 + i, now) });
    if (i % 2 === 0) memberships.push({ userId: f.id, artistId: "a_mira", joinedAt: iso(-90, now) });
    if (i % 3 === 0) memberships.push({ userId: f.id, artistId: "a_kairo", joinedAt: iso(-60, now) });
  });

  // Ledgers: one historical grant per fan so balances are derived, never stored.
  const xpTransactions: Ledger[] = [];
  const coinTransactions: Ledger[] = [];
  fanSeeds.forEach((f) => {
    // Spread part of each fan's XP over the last 14 days so engagement charts have real history.
    let recent = Math.round(f.xp * 0.4);
    let n = 0;
    while (recent > 20) {
      const amt = Math.min(recent, 20 + Math.round(rand() * 50));
      const day = -Math.floor(Math.pow(rand(), 1.5) * 14) - rand() * 0.9; // skewed towards recent days
      xpTransactions.push({ id: `xp_hist_${f.id}_${n++}`, userId: f.id, artistId: "a_nova", amount: amt, reason: "Quest activity", refType: "seed", refId: f.id, createdAt: iso(day, now) });
      recent -= amt;
    }
    const recentTotal = xpTransactions.filter((t) => t.userId === f.id).reduce((s, t) => s + t.amount, 0);
    xpTransactions.push({ id: `xp_seed_${f.id}`, userId: f.id, artistId: "a_nova", amount: f.xp - recentTotal, reason: "Historical activity", refType: "seed", refId: f.id, createdAt: iso(-30, now) });
    coinTransactions.push({ id: `fc_seed_${f.id}`, userId: f.id, artistId: "a_nova", amount: f.coins, reason: "Historical activity", refType: "seed", refId: f.id, createdAt: iso(-30, now) });
  });

  const campaigns: DB["campaigns"] = [
    {
      id: "c_neon", artistId: "a_nova", title: "Neon Nights Tour Countdown", description: "Warm-up campaign before the autumn tour: playlist building, city votes and a tour-diary quiz.",
      prompt: "We announce the autumn tour next week. Get fans hyped and voting for bonus cities.", status: "ended", durationDays: 14,
      startsAt: iso(-60, now), endsAt: iso(-46, now), milestones: [{ label: "10k city votes", target: 10000, metric: "votes" }],
      suggestedRewards: [], source: "mock", createdAt: iso(-61, now),
    },
  ];

  const quests: DB["quests"] = [
    { id: "q_daily_listen", artistId: "a_nova", title: "Daily spin", description: "Play today's featured track from Nova Lux and keep your streak alive.", kind: "action", cadence: "daily", segment: "all", xp: 20, coins: 10, active: true },
    { id: "q_quiz_album", artistId: "a_nova", title: "Afterglow trivia", description: "How well do you know Nova's last record?", kind: "quiz", cadence: "weekly", segment: "music", xp: 60, coins: 25, question: "Which city is the title track of 'Glass Hearts' named after?", options: ["Lisbon", "Bucharest", "Berlin", "Oslo"], answerIndex: 1, active: true },
    { id: "q_discover", artistId: "a_nova", title: "Start here: meet Nova", description: "Read Nova's story and listen to the three essential tracks.", kind: "action", cadence: "campaign", segment: "new", xp: 50, coins: 30, active: true },
    { id: "q_cover_art", artistId: "a_nova", title: "Redesign a single cover", description: "Post your own take on any Nova Lux single artwork.", kind: "create", cadence: "weekly", segment: "creative", xp: 90, coins: 40, active: true },
    { id: "q_loyal_story", artistId: "a_nova", title: "Your first Nova show", description: "Share the story of your first Nova Lux concert for the tour zine.", kind: "create", cadence: "campaign", segment: "loyal", xp: 80, coins: 45, active: true },
    { id: "q_mira_daily", artistId: "a_mira", title: "Sunrise session", description: "Listen to Mira's acoustic set of the day.", kind: "action", cadence: "daily", segment: "all", xp: 15, coins: 10, active: true },
    { id: "q_kairo_quiz", artistId: "a_kairo", title: "Percussion ID", description: "Name the instrument behind KAIRO's signature groove.", kind: "quiz", cadence: "weekly", segment: "all", xp: 40, coins: 20, question: "Which instrument opens 'Lagos Drift'?", options: ["Talking drum", "Djembe", "Cajón", "Tabla"], answerIndex: 0, active: true },
  ];

  const challenges: DB["challenges"] = [
    {
      id: "ch_midnight", artistId: "a_nova", title: "Unlock 'Midnight Signal'", description: "When the community reaches 10,000 points together, Nova drops a 60-second preview of the unreleased track 'Midnight Signal'.",
      goal: 10_000, rewardTitle: "Unreleased preview: 'Midnight Signal'", rewardPreview: "60s studio preview + handwritten lyric sheet scan", endsAt: iso(9, now),
    },
    {
      id: "ch_mira", artistId: "a_mira", title: "Acoustic livestream", description: "Hit 5,000 points to unlock a surprise acoustic livestream.", goal: 5000,
      rewardTitle: "Surprise acoustic livestream", rewardPreview: "45-minute set from Mira's living room", endsAt: iso(12, now),
    },
  ];

  const contributions: DB["contributions"] = [];
  let midnightTotal = 0;
  fanSeeds.forEach((f, i) => {
    if (f.id === "u_sam" || f.id === "u_ana") return;
    const amount = f.id === "u_lea" ? 900 : f.id === "u_dan" ? 520 : Math.round(150 + rand() * 380);
    if (midnightTotal + amount > 7420) return;
    midnightTotal += amount;
    contributions.push({ id: `ct_${i}`, challengeId: "ch_midnight", userId: f.id, amount, source: i % 3 === 0 ? "quest" : "coins", createdAt: iso(-rand() * 8, now) });
  });
  // top up to a nice demo-friendly number
  if (midnightTotal < 7420) contributions.push({ id: "ct_topup", challengeId: "ch_midnight", userId: "u_f3", amount: 7420 - midnightTotal, source: "quest", createdAt: iso(-1, now) });
  contributions.push({ id: "ct_mira1", challengeId: "ch_mira", userId: "u_lea", amount: 1900, source: "coins", createdAt: iso(-2, now) });

  const rewards: DB["rewards"] = [
    { id: "r_wallpaper", artistId: "a_nova", name: "Afterglow wallpaper pack", description: "6 exclusive phone & desktop wallpapers from the album shoot.", cost: 80, stock: 999, minLevel: 1, category: "digital" },
    { id: "r_early", artistId: "a_nova", name: "24h early access", description: "Hear the next single a full day before release.", cost: 250, stock: 500, minLevel: 2, category: "early-access" },
    { id: "r_merch", artistId: "a_nova", name: "20% merch discount", description: "One-time code for the official Nova Lux store.", cost: 300, stock: 200, minLevel: 2, category: "merch" },
    { id: "r_tickets", artistId: "a_nova", name: "2 tickets: Bucharest show", description: "Pair of GA tickets to the Afterglow Club tour opener.", cost: 1200, stock: 10, minLevel: 3, category: "tickets" },
    { id: "r_meet", artistId: "a_nova", name: "Virtual meet & greet", description: "10-minute video call with Nova and a signed polaroid.", cost: 2000, stock: 5, minLevel: 4, category: "meet" },
    { id: "r_backstage", artistId: "a_nova", name: "Backstage pass", description: "Soundcheck + backstage tour on any tour date.", cost: 3500, stock: 2, minLevel: 5, category: "backstage" },
    { id: "r_mira_lyric", artistId: "a_mira", name: "Signed lyric card", description: "Hand-signed lyric card mailed to you.", cost: 400, stock: 50, minLevel: 2, category: "merch" },
  ];

  const posts: DB["posts"] = [
    { id: "p1", artistId: "a_nova", kind: "announcement", body: "Album #3 is DONE. Mixing wrapped last night at 4am. 'Afterglow Club' is the most 'us' record I've made, and I can't wait for you to live inside it this summer. 💜", likes: ["u_lea", "u_dan", "u_f1", "u_f2", "u_f5"], createdAt: iso(-2, now) },
    { id: "p2", artistId: "a_nova", kind: "exclusive", exclusiveMinLevel: 3, body: "True Fans+: here's the handwritten tracklist from the studio wall. Track 7 has a story I'll tell you soon.", likes: ["u_lea", "u_dan"], createdAt: iso(-4, now) },
    { id: "p3", artistId: "a_mira", kind: "announcement", body: "Writing by the sea this week. New songs smell like salt. 🌊", likes: ["u_f0", "u_f4"], createdAt: iso(-1, now) },
    { id: "p4", artistId: "a_kairo", kind: "announcement", body: "Recorded a full percussion ensemble in one take today. Sending this energy straight into the next EP.", likes: ["u_f9"], createdAt: iso(-3, now) },
  ];

  const comments: DB["comments"] = [
    { id: "cm1", postId: "p1", userId: "u_lea", body: "I've been waiting for this since the last tour. Please play it live in Bucharest first!", createdAt: iso(-2, now) },
    { id: "cm2", postId: "p1", userId: "u_dan", body: "Hoping for more analog synths like the first EP, that warm sound is everything.", createdAt: iso(-2, now) },
    { id: "cm3", postId: "p1", userId: "u_f2", body: "Love it! Please do a music video at the seaside, neon + beach would be iconic.", createdAt: iso(-1.5, now) },
    { id: "cm4", postId: "p1", userId: "u_f6", body: "Ticket prices last time were too high honestly, hope this tour is more affordable.", createdAt: iso(-1.2, now) },
    { id: "cm5", postId: "p1", userId: "u_f10", body: "The countdown is killing me. Drop a teaser please!!", createdAt: iso(-1, now) },
    { id: "cm6", postId: "p2", userId: "u_lea", body: "Track 7 is going to make me cry, I can feel it.", createdAt: iso(-3, now) },
  ];

  const polls: DB["polls"] = [
    { id: "pl1", artistId: "a_nova", question: "Which song should open the summer tour?", options: ["Glass Hearts", "Afterglow Club", "Static Love", "Neon Rain"], closesAt: iso(5, now) },
  ];
  const votes: DB["votes"] = [];
  fanSeeds.forEach((f, i) => {
    if (f.id === "u_ana" || f.id === "u_sam") return;
    votes.push({ id: `v_${i}`, pollId: "pl1", userId: f.id, optionIndex: [1, 0, 1, 3, 1, 2][i % 6] });
  });

  const submissions: DB["submissions"] = [
    { id: "s1", artistId: "a_nova", userId: "u_f1", kind: "music-video-idea", title: "Rooftop rave at golden hour", body: "Shoot the video on a Bucharest rooftop at sunset, fans dancing with LED wristbands that sync to the beat.", imageHue: 300, status: "pending", createdAt: iso(-3, now) },
    { id: "s2", artistId: "a_nova", userId: "u_f5", kind: "music-video-idea", title: "Neon beach drive", body: "Retro convertible driving along the Black Sea coast at night, neon signs reflecting on the car. Very 80s.", imageHue: 320, status: "pending", createdAt: iso(-2.5, now) },
    { id: "s3", artistId: "a_nova", userId: "u_f9", kind: "promo-concept", title: "Lyric scavenger hunt", body: "Hide lyric posters around 10 cities with QR codes; first fan to scan each gets early access.", imageHue: 260, status: "featured", createdAt: iso(-2, now) },
    { id: "s4", artistId: "a_nova", userId: "u_dan", kind: "music-video-idea", title: "One-take studio session", body: "A single continuous shot through the studio showing how the song was built layer by layer, synth by synth.", imageHue: 280, status: "pending", createdAt: iso(-1.8, now) },
    { id: "s5", artistId: "a_nova", userId: "u_f13", kind: "artwork", title: "Afterglow pixel poster", body: "Pixel-art poster of Nova on a neon dancefloor, made for the album week.", imageHue: 340, status: "accepted", createdAt: iso(-1.5, now) },
    { id: "s6", artistId: "a_nova", userId: "u_f17", kind: "music-video-idea", title: "Seaside sunset party", body: "Beach party at sunset with fans, bonfires and neon lights. Summer energy for the single.", imageHue: 20, status: "pending", createdAt: iso(-1, now) },
    { id: "s7", artistId: "a_nova", userId: "u_f2", kind: "promo-concept", title: "Dance challenge", body: "A simple 8-count dance for the chorus that fans can post as short videos.", imageHue: 310, status: "pending", createdAt: iso(-0.6, now) },
  ];

  const achievements: DB["achievements"] = [
    { id: "ach_first_quest", name: "First Quest", description: "Complete your first quest.", icon: "Sparkles" },
    { id: "ach_creator", name: "Co-Creator", description: "Submit a creative idea to an artist.", icon: "Palette" },
    { id: "ach_unlocker", name: "Unlocker", description: "Contribute to a community unlock.", icon: "LockOpen" },
    { id: "ach_voter", name: "Voice of the Fans", description: "Vote in a community poll.", icon: "Vote" },
    { id: "ach_collector", name: "Collector", description: "Redeem your first reward.", icon: "Gift" },
    { id: "ach_truefan", name: "True Fan", description: "Reach level 3.", icon: "Heart" },
    { id: "ach_streak", name: "On Fire", description: "Keep a 7-day streak.", icon: "Flame" },
    { id: "ach_featured", name: "Featured", description: "Have a submission featured by an artist.", icon: "Star" },
  ];
  const userAchievements: DB["userAchievements"] = [
    { userId: "u_ana", achievementId: "ach_first_quest", createdAt: iso(-20, now) },
    { userId: "u_ana", achievementId: "ach_voter", createdAt: iso(-15, now) },
    { userId: "u_lea", achievementId: "ach_first_quest", createdAt: iso(-180, now) },
    { userId: "u_lea", achievementId: "ach_truefan", createdAt: iso(-120, now) },
    { userId: "u_lea", achievementId: "ach_streak", createdAt: iso(-100, now) },
    { userId: "u_lea", achievementId: "ach_unlocker", createdAt: iso(-8, now) },
    { userId: "u_dan", achievementId: "ach_first_quest", createdAt: iso(-90, now) },
    { userId: "u_dan", achievementId: "ach_creator", createdAt: iso(-2, now) },
    { userId: "u_f9", achievementId: "ach_featured", createdAt: iso(-1, now) },
  ];

  return {
    users, fanProfiles, artists, memberships, campaigns, quests, questCompletions: [],
    xpTransactions, coinTransactions, rewards, redemptions: [], challenges, contributions,
    posts, comments, polls, votes, submissions, achievements, userAchievements, insights: [],
  };
}
