-- Notification preferences stored as JSON on profiles
alter table public.profiles
  add column if not exists notification_preferences jsonb;

-- Notification log (in-app + WhatsApp deliveries)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (
    kind in (
      'breakfast_reminder',
      'lunch_reminder',
      'dinner_reminder',
      'water_reminder',
      'weekly_report',
      'near_target',
      'exercise_missed'
    )
  ),
  channel text not null check (channel in ('in_app', 'whatsapp')),
  title text not null,
  body text not null,
  sent_at timestamptz not null default now(),
  read boolean not null default false
);

create index if not exists notifications_user_sent_idx
  on public.notifications (user_id, sent_at desc);

create index if not exists notifications_user_kind_idx
  on public.notifications (user_id, kind, sent_at desc);

alter table public.notifications enable row level security;

create policy "Users can view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users can update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Service role manages notifications"
  on public.notifications for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
