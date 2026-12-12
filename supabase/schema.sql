-- FanStage relational schema (Supabase / PostgreSQL)
-- Mirrors src/lib/types.ts one-to-one. The demo runs on a local JSON store with the same
-- shape; apply this schema + seed.sql to move the data layer to Supabase.

create extension if not exists "pgcrypto";

create type user_role as enum ('fan', 'artist');
create type fan_segment as enum ('music', 'creative', 'new', 'loyal');
create type quest_segment as enum ('all', 'music', 'creative', 'new', 'loyal');
create type quest_kind as enum ('quiz', 'action', 'create', 'social');
create type quest_cadence as enum ('daily', 'weekly', 'campaign');
create type ai_source as enum ('ai', 'mock');

create table users (
  id text primary key,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  handle text not null unique,
  role user_role not null,
  avatar_hue int not null default 280,
  artist_id text,
  created_at timestamptz not null default now()
);

create table artists (
  id text primary key,
  slug text not null unique,
  name text not null,
  genre text not null,
  bio text not null default '',
  hue int not null,
  hue2 int not null,
  monthly_listeners int not null default 0,
  verified boolean not null default false
);
alter table users add constraint users_artist_fk foreign key (artist_id) references artists(id);

create table fan_profiles (
  user_id text primary key references users(id) on delete cascade,
  segment fan_segment not null,
  interests text[] not null default '{}',
  bio text not null default '',
  streak_days int not null default 0
);

create table artist_memberships (
  user_id text references users(id) on delete cascade,
  artist_id text references artists(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);

create table campaigns (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  title text not null,
  description text not null,
  prompt text not null,
  status text not null check (status in ('draft', 'published', 'ended')),
  duration_days int not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  milestones jsonb not null default '[]',
  suggested_rewards jsonb not null default '[]',
  plan jsonb,
  source ai_source not null,
  model text,
  created_at timestamptz not null default now()
);

create table quests (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  campaign_id text references campaigns(id) on delete cascade,
  title text not null,
  description text not null,
  kind quest_kind not null,
  cadence quest_cadence not null,
  segment quest_segment not null default 'all',
  xp int not null check (xp >= 0),
  coins int not null check (coins >= 0),
  question text,
  options text[],
  answer_index int,
  active boolean not null default true
);

-- period_key = 'campaign' | 'YYYY-MM-DD' | 'YYYY-Www': the unique key makes duplicate completion impossible.
create table quest_completions (
  id text primary key,
  quest_id text not null references quests(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  period_key text not null,
  created_at timestamptz not null default now(),
  unique (quest_id, user_id, period_key)
);

-- Append-only ledgers: balances are always derived (sum), never stored.
create table xp_transactions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  artist_id text references artists(id),
  amount int not null,
  reason text not null,
  ref_type text not null,
  ref_id text not null,
  created_at timestamptz not null default now()
);

create table fancoin_transactions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  artist_id text references artists(id),
  amount int not null,
  reason text not null,
  ref_type text not null,
  ref_id text not null,
  created_at timestamptz not null default now()
);

create table rewards (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  name text not null,
  description text not null default '',
  cost int not null check (cost > 0),
  stock int not null check (stock >= 0),
  min_level int not null default 1 check (min_level between 1 and 5),
  category text not null
);

create table reward_redemptions (
  id text primary key,
  reward_id text not null references rewards(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now(),
  unique (reward_id, user_id) -- one claim per fan per reward
);

create table community_challenges (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  campaign_id text references campaigns(id) on delete set null,
  title text not null,
  description text not null,
  goal int not null check (goal > 0),
  reward_title text not null,
  reward_preview text not null,
  ends_at timestamptz not null,
  unlocked_at timestamptz
);

create table community_contributions (
  id text primary key,
  challenge_id text not null references community_challenges(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  amount int not null check (amount > 0),
  source text not null check (source in ('coins', 'quest')),
  created_at timestamptz not null default now()
);

create table posts (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  body text not null,
  kind text not null check (kind in ('announcement', 'exclusive', 'campaign')),
  exclusive_min_level int,
  created_at timestamptz not null default now()
);

create table post_likes (
  post_id text references posts(id) on delete cascade,
  user_id text references users(id) on delete cascade,
  primary key (post_id, user_id)
);

create table comments (
  id text primary key,
  post_id text not null references posts(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table polls (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  question text not null,
  options text[] not null,
  closes_at timestamptz not null
);

create table votes (
  id text primary key,
  poll_id text not null references polls(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  option_index int not null,
  unique (poll_id, user_id)
);

create table fan_submissions (
  id text primary key,
  artist_id text not null references artists(id) on delete cascade,
  campaign_id text references campaigns(id) on delete set null,
  user_id text not null references users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null,
  image_hue int,
  status text not null default 'pending' check (status in ('pending', 'featured', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

create table achievements (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null
);

create table user_achievements (
  user_id text references users(id) on delete cascade,
  achievement_id text references achievements(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table community_insights (
  artist_id text primary key references artists(id) on delete cascade,
  source ai_source not null,
  generated_at timestamptz not null default now(),
  data jsonb not null
);

-- Helpful views
create view fan_balances as
select u.id as user_id,
  coalesce((select sum(amount) from xp_transactions x where x.user_id = u.id), 0) as xp,
  coalesce((select sum(amount) from fancoin_transactions f where f.user_id = u.id), 0) as fancoins
from users u where u.role = 'fan';

create view challenge_progress as
select c.id as challenge_id, c.goal,
  coalesce(sum(cc.amount), 0) as total,
  count(distinct cc.user_id) as contributors
from community_challenges c left join community_contributions cc on cc.challenge_id = c.id
group by c.id;

create index on xp_transactions (user_id);
create index on xp_transactions (artist_id, created_at);
create index on fancoin_transactions (user_id);
create index on quests (artist_id) where active;
create index on fan_submissions (artist_id, status);
create index on community_contributions (challenge_id);

-- Row Level Security: reads are public for community content; all writes go through
-- server-side code using the service role, which validates every action.
alter table users enable row level security;
alter table fan_profiles enable row level security;
alter table xp_transactions enable row level security;
alter table fancoin_transactions enable row level security;
alter table reward_redemptions enable row level security;
alter table quest_completions enable row level security;
create policy "own ledger" on xp_transactions for select using (user_id = (select id from users where auth_user_id = auth.uid()));
create policy "own coins" on fancoin_transactions for select using (user_id = (select id from users where auth_user_id = auth.uid()));
create policy "own redemptions" on reward_redemptions for select using (user_id = (select id from users where auth_user_id = auth.uid()));
create policy "own completions" on quest_completions for select using (user_id = (select id from users where auth_user_id = auth.uid()));
create policy "public profiles" on users for select using (true);
create policy "public fan profiles" on fan_profiles for select using (true);
