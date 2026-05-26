-- Gamification: streaks, badges, points ledger

create table if not exists public.streaks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_log_date date,
  updated_at timestamptz not null default now()
);

drop trigger if exists streaks_set_updated_at on public.streaks;
create trigger streaks_set_updated_at
before update on public.streaks
for each row execute function public.set_updated_at();

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  badge_id text not null check (
    badge_id in (
      'pehla_qadam',
      'hafte_ki_aag',
      'teen_hafte',
      'target_pe',
      'active_banda',
      'pehla_kg',
      'paani_wala',
      'ramadan_warrior'
    )
  ),
  awarded_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

create index if not exists user_badges_user_idx
  on public.user_badges (user_id, awarded_at desc);

create table if not exists public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (
    kind in (
      'food_log',
      'exercise_log',
      'weight_log',
      'water_log',
      'calorie_target_hit',
      'streak_bonus'
    )
  ),
  points integer not null check (points > 0),
  metadata jsonb,
  awarded_at timestamptz not null default now()
);

create index if not exists points_ledger_user_awarded_idx
  on public.points_ledger (user_id, awarded_at desc);

alter table public.streaks enable row level security;
alter table public.user_badges enable row level security;
alter table public.points_ledger enable row level security;

create policy "Users can read own streak"
  on public.streaks for select using (auth.uid() = user_id);
create policy "Users can read own badges"
  on public.user_badges for select using (auth.uid() = user_id);
create policy "Users can read own points"
  on public.points_ledger for select using (auth.uid() = user_id);

create policy "Service role writes gamification"
  on public.streaks for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "Service role writes badges"
  on public.user_badges for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "Service role writes points"
  on public.points_ledger for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
