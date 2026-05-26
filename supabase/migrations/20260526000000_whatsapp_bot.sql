-- Add NutriAI code + WhatsApp linkage to profiles
alter table public.profiles
  add column if not exists nutriai_code text unique,
  add column if not exists whatsapp_number text;

create unique index if not exists profiles_nutriai_code_idx
  on public.profiles (nutriai_code);

-- WhatsApp bot conversation state
create table if not exists public.whatsapp_users (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  state text not null default 'idle' check (
    state in ('idle', 'awaiting_mode', 'awaiting_family_code', 'caregiver_active')
  ),
  active_managed_user_id uuid references auth.users (id) on delete set null,
  managed_user_ids uuid[] not null default '{}',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists whatsapp_users_user_id_idx
  on public.whatsapp_users (user_id);

drop trigger if exists whatsapp_users_set_updated_at on public.whatsapp_users;
create trigger whatsapp_users_set_updated_at
before update on public.whatsapp_users
for each row execute function public.set_updated_at();

alter table public.whatsapp_users enable row level security;

-- Service role only: webhook reads/writes via service key, not user JWT
create policy "Service role manages whatsapp users"
  on public.whatsapp_users for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
