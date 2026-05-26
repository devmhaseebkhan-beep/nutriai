-- Water intake logs for dashboard

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  glasses integer not null default 0 check (glasses >= 0 and glasses <= 24),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

alter table public.water_logs enable row level security;

create policy "Users can view own water logs"
  on public.water_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own water logs"
  on public.water_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own water logs"
  on public.water_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists water_logs_set_updated_at on public.water_logs;
create trigger water_logs_set_updated_at
before update on public.water_logs
for each row execute function public.set_updated_at();
