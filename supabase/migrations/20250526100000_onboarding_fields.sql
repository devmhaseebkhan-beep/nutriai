-- Onboarding profile fields for NutriAI Pakistan

alter table public.profiles
  add column if not exists name text,
  add column if not exists target_weight numeric(5, 2),
  add column if not exists timeline_weeks integer,
  add column if not exists bmr numeric(8, 2),
  add column if not exists tdee numeric(8, 2),
  add column if not exists target_calories numeric(8, 2),
  add column if not exists macros jsonb;

alter table public.profiles drop constraint if exists profiles_activity_level_check;
alter table public.profiles add constraint profiles_activity_level_check check (
  activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active', 'extra_active')
);
