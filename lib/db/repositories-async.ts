/**
 * Dual-mode async repository.
 *
 * Every function dispatches on USE_FAKE_DB:
 *   - fake mode: re-uses the sync helpers in `repositories.ts`
 *   - supabase mode: uses the service-role admin client and bypasses RLS
 *     (always scoped explicitly by user_id)
 *
 * Return shapes stay snake_case (FakeProfile / FakeStreak / etc.) so the
 * gamification engine + notification scheduler can stay shape-stable.
 */

import { useFakeDb } from "@/lib/db/config";
import { newId, nowIso } from "@/lib/db/fake-store";
import { sumFoodLogMacros } from "@/lib/calculations";
import { createAdminClient } from "@/lib/supabase/admin";
import { mergePreferences } from "@/lib/notifications/preferences";
import type {
  FakeExerciseLog,
  FakeFoodLog,
  FakeNotification,
  FakePointsEntry,
  FakeProfile,
  FakeStreak,
  FakeUserBadge,
  FakeWaterLog,
  FakeWeightLog,
  FakeWhatsAppUser,
  WhatsAppConversationState,
} from "@/lib/db/fake-store";
import type {
  BadgeId,
  FoodItem,
  GamificationEventKind,
  NotificationChannel,
  NotificationKind,
  NotificationPreferences,
} from "@/types";

import * as fake from "@/lib/db/repositories";

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export async function getProfileByUserIdAsync(
  userId: string
): Promise<FakeProfile | null> {
  if (useFakeDb()) return fake.getProfileByUserId(userId);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return profileRowToFake(data);
}

function profileRowToFake(row: {
  id: string;
  user_id: string;
  name: string | null;
  age: number;
  gender: FakeProfile["gender"];
  height: number;
  weight: number;
  activity_level: FakeProfile["activity_level"];
  goal: FakeProfile["goal"];
  target_weight: number | null;
  timeline_weeks: number | null;
  bmr: number | null;
  tdee: number | null;
  target_calories: number | null;
  macros: FakeProfile["macros"];
  onboarding_completed: boolean;
  nutriai_code: string | null;
  whatsapp_number: string | null;
  notification_preferences: NotificationPreferences | null;
  created_at: string;
  updated_at: string;
}): FakeProfile {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    age: row.age,
    gender: row.gender,
    height: row.height,
    weight: row.weight,
    activity_level: row.activity_level,
    goal: row.goal,
    target_weight: row.target_weight,
    timeline_weeks: row.timeline_weeks,
    bmr: row.bmr,
    tdee: row.tdee,
    target_calories: row.target_calories,
    macros: row.macros,
    onboarding_completed: row.onboarding_completed,
    nutriai_code: row.nutriai_code,
    whatsapp_number: row.whatsapp_number,
    notification_preferences: row.notification_preferences,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getProfileByNutriaiCodeAsync(
  code: string
): Promise<FakeProfile | null> {
  if (useFakeDb()) return fake.getProfileByNutriaiCode(code);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("nutriai_code", code)
    .maybeSingle();

  if (error || !data) return null;
  return profileRowToFake(data);
}

export async function setProfileWhatsappNumberAsync(
  userId: string,
  phone: string
): Promise<void> {
  if (useFakeDb()) {
    fake.setProfileWhatsappNumber(userId, phone);
    return;
  }

  const supabase = createAdminClient();
  await supabase
    .from("profiles")
    .update({ whatsapp_number: phone, updated_at: nowIso() })
    .eq("user_id", userId);
}

// ---------------------------------------------------------------------------
// Logs (read helpers used by gamification + scheduler)
// ---------------------------------------------------------------------------

export async function listFoodLogsAsync(
  userId: string,
  date?: string
): Promise<FakeFoodLog[]> {
  if (useFakeDb()) return fake.listFoodLogs(userId, date);

  const supabase = createAdminClient();
  let query = supabase
    .from("food_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });
  if (date) query = query.eq("date", date);

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    date: row.date,
    items: row.items,
    total_calories: row.total_calories,
    macros: row.macros,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}

export async function listExerciseLogsAsync(
  userId: string,
  date?: string
): Promise<FakeExerciseLog[]> {
  if (useFakeDb()) return fake.listExerciseLogs(userId, date);

  const supabase = createAdminClient();
  let query = supabase
    .from("exercise_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });
  if (date) query = query.eq("date", date);

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    date: row.date,
    activity: row.activity,
    duration: row.duration,
    calories_burned: row.calories_burned,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}

export async function listWeightLogsAsync(
  userId: string,
  date?: string
): Promise<FakeWeightLog[]> {
  if (useFakeDb()) return fake.listWeightLogs(userId, date);

  const supabase = createAdminClient();
  let query = supabase
    .from("weight_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });
  if (date) query = query.eq("date", date);

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    date: row.date,
    weight: row.weight,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}

export async function listWaterLogsForUserAsync(
  userId: string
): Promise<FakeWaterLog[]> {
  if (useFakeDb()) return fake.listWaterLogsForUser(userId);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("water_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });

  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    date: row.date,
    glasses: row.glasses,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}

// ---------------------------------------------------------------------------
// Gamification: streak
// ---------------------------------------------------------------------------

export async function getStreakAsync(
  userId: string
): Promise<FakeStreak | null> {
  if (useFakeDb()) return fake.getStreak(userId);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("streaks")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return {
    user_id: data.user_id,
    current_streak: data.current_streak,
    longest_streak: data.longest_streak,
    last_log_date: data.last_log_date,
    updated_at: data.updated_at,
  };
}

export async function upsertStreakAsync(
  userId: string,
  data: {
    currentStreak: number;
    longestStreak: number;
    lastLogDate: string | null;
  }
): Promise<FakeStreak> {
  if (useFakeDb()) return fake.upsertStreak(userId, data);

  const supabase = createAdminClient();
  const { data: row, error } = await supabase
    .from("streaks")
    .upsert(
      {
        user_id: userId,
        current_streak: data.currentStreak,
        longest_streak: data.longestStreak,
        last_log_date: data.lastLogDate,
        updated_at: nowIso(),
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error || !row) {
    throw new Error(`Failed to upsert streak: ${error?.message ?? "no row"}`);
  }

  return {
    user_id: row.user_id,
    current_streak: row.current_streak,
    longest_streak: row.longest_streak,
    last_log_date: row.last_log_date,
    updated_at: row.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Gamification: badges
// ---------------------------------------------------------------------------

export async function listBadgesAsync(
  userId: string
): Promise<FakeUserBadge[]> {
  if (useFakeDb()) return fake.listBadges(userId);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("user_badges")
    .select("*")
    .eq("user_id", userId)
    .order("awarded_at", { ascending: false });

  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    badge_id: row.badge_id,
    awarded_at: row.awarded_at,
  }));
}

export async function awardBadgeIfMissingAsync(
  userId: string,
  badgeId: BadgeId
): Promise<FakeUserBadge | null> {
  if (useFakeDb()) return fake.awardBadgeIfMissing(userId, badgeId);

  const supabase = createAdminClient();

  const { data: existing } = await supabase
    .from("user_badges")
    .select("*")
    .eq("user_id", userId)
    .eq("badge_id", badgeId)
    .maybeSingle();

  if (existing) {
    return {
      id: existing.id,
      user_id: existing.user_id,
      badge_id: existing.badge_id,
      awarded_at: existing.awarded_at,
    };
  }

  const { data, error } = await supabase
    .from("user_badges")
    .insert({
      id: newId(),
      user_id: userId,
      badge_id: badgeId,
      awarded_at: nowIso(),
    })
    .select("*")
    .single();

  if (error || !data) return null;
  return {
    id: data.id,
    user_id: data.user_id,
    badge_id: data.badge_id,
    awarded_at: data.awarded_at,
  };
}

// ---------------------------------------------------------------------------
// Gamification: points
// ---------------------------------------------------------------------------

export async function listPointsForUserAsync(
  userId: string,
  sinceIso?: string
): Promise<FakePointsEntry[]> {
  if (useFakeDb()) {
    const all = fake.listPointsForUser(userId);
    return sinceIso ? all.filter((entry) => entry.awarded_at >= sinceIso) : all;
  }

  const supabase = createAdminClient();
  let query = supabase
    .from("points_ledger")
    .select("*")
    .eq("user_id", userId)
    .order("awarded_at", { ascending: false });
  if (sinceIso) query = query.gte("awarded_at", sinceIso);

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    kind: row.kind,
    points: row.points,
    metadata: row.metadata,
    awarded_at: row.awarded_at,
  }));
}

export async function insertPointsEntryAsync(data: {
  userId: string;
  kind: GamificationEventKind;
  points: number;
  metadata?: Record<string, unknown> | null;
}): Promise<FakePointsEntry> {
  if (useFakeDb()) return fake.insertPointsEntry(data);

  const supabase = createAdminClient();
  const { data: row, error } = await supabase
    .from("points_ledger")
    .insert({
      id: newId(),
      user_id: data.userId,
      kind: data.kind,
      points: data.points,
      metadata: data.metadata ?? null,
      awarded_at: nowIso(),
    })
    .select("*")
    .single();

  if (error || !row) {
    throw new Error(`Failed to insert points: ${error?.message ?? "no row"}`);
  }

  return {
    id: row.id,
    user_id: row.user_id,
    kind: row.kind,
    points: row.points,
    metadata: row.metadata,
    awarded_at: row.awarded_at,
  };
}

export async function sumPointsForUserAsync(
  userId: string,
  sinceIso?: string
): Promise<number> {
  if (useFakeDb()) return fake.sumPointsForUser(userId, sinceIso);

  const supabase = createAdminClient();
  let query = supabase
    .from("points_ledger")
    .select("points")
    .eq("user_id", userId);
  if (sinceIso) query = query.gte("awarded_at", sinceIso);

  const { data, error } = await query;
  if (error || !data) return 0;
  return data.reduce(
    (sum: number, row: { points: number }) => sum + row.points,
    0
  );
}

export async function leaderboardWeeklyAsync(
  limit = 20
): Promise<Array<{ userId: string; name: string; points: number }>> {
  if (useFakeDb()) return fake.leaderboardWeekly(limit);

  const supabase = createAdminClient();
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: ledger, error } = await supabase
    .from("points_ledger")
    .select("user_id, points")
    .gte("awarded_at", since);

  if (error || !ledger) return [];

  const totals = new Map<string, number>();
  for (const entry of ledger as Array<{ user_id: string; points: number }>) {
    totals.set(
      entry.user_id,
      (totals.get(entry.user_id) ?? 0) + entry.points
    );
  }

  const topIds = Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  if (topIds.length === 0) return [];

  const userIds = topIds.map(([id]) => id);
  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, name")
    .in("user_id", userIds);

  const nameMap = new Map<string, string>();
  for (const profile of (profiles ?? []) as Array<{
    user_id: string;
    name: string | null;
  }>) {
    nameMap.set(profile.user_id, profile.name ?? "Anonymous");
  }

  return topIds.map(([userId, points]) => ({
    userId,
    name: nameMap.get(userId) ?? "Anonymous",
    points,
  }));
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function getNotificationPreferencesAsync(
  userId: string
): Promise<NotificationPreferences> {
  if (useFakeDb()) return fake.getNotificationPreferences(userId);

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("profiles")
    .select("notification_preferences")
    .eq("user_id", userId)
    .maybeSingle();

  return mergePreferences(data?.notification_preferences ?? null);
}

export async function updateNotificationPreferencesAsync(
  userId: string,
  preferences: NotificationPreferences
): Promise<NotificationPreferences> {
  if (useFakeDb()) return fake.updateNotificationPreferences(userId, preferences);

  const supabase = createAdminClient();
  const merged = mergePreferences(preferences);
  const { error } = await supabase
    .from("profiles")
    .update({
      notification_preferences: merged,
      updated_at: nowIso(),
    })
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to update preferences: ${error.message}`);
  }

  return merged;
}

export async function listProfilesWithNotificationsEnabledAsync(): Promise<
  FakeProfile[]
> {
  if (useFakeDb()) return fake.listProfilesWithNotificationsEnabled();

  const supabase = createAdminClient();
  // Fetch every profile then filter in app — Supabase JSON column filter for
  // a deeply-nested key isn't worth the gymnastics here. Profile counts are
  // modest in a single tenant; revisit with `->>` JSONB filters if it grows.
  const { data, error } = await supabase.from("profiles").select("*");
  if (error || !data) return [];

  return (data as Parameters<typeof profileRowToFake>[0][])
    .map(profileRowToFake)
    .filter((profile) => {
      const prefs = mergePreferences(profile.notification_preferences);
      return prefs.enabled && !prefs.silentMode;
    });
}

export async function findRecentNotificationAsync(
  userId: string,
  kind: NotificationKind,
  sinceIso: string
): Promise<FakeNotification | null> {
  if (useFakeDb()) return fake.findRecentNotification(userId, kind, sinceIso);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .eq("kind", kind)
    .gte("sent_at", sinceIso)
    .order("sent_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return {
    id: data.id,
    user_id: data.user_id,
    kind: data.kind,
    channel: data.channel,
    title: data.title,
    body: data.body,
    sent_at: data.sent_at,
    read: data.read,
  };
}

export async function insertNotificationAsync(data: {
  userId: string;
  kind: NotificationKind;
  channel: NotificationChannel;
  title: string;
  body: string;
}): Promise<FakeNotification> {
  if (useFakeDb()) return fake.insertNotification(data);

  const supabase = createAdminClient();
  const { data: row, error } = await supabase
    .from("notifications")
    .insert({
      id: newId(),
      user_id: data.userId,
      kind: data.kind,
      channel: data.channel,
      title: data.title,
      body: data.body,
      sent_at: nowIso(),
      read: false,
    })
    .select("*")
    .single();

  if (error || !row) {
    throw new Error(
      `Failed to insert notification: ${error?.message ?? "no row"}`
    );
  }

  return {
    id: row.id,
    user_id: row.user_id,
    kind: row.kind,
    channel: row.channel,
    title: row.title,
    body: row.body,
    sent_at: row.sent_at,
    read: row.read,
  };
}

// ---------------------------------------------------------------------------
// WhatsApp users
// ---------------------------------------------------------------------------

function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

export async function getWhatsappUserAsync(
  phone: string
): Promise<FakeWhatsAppUser | null> {
  if (useFakeDb()) return fake.getWhatsappUser(phone);

  const supabase = createAdminClient();
  const normalized = normalizePhone(phone);
  const { data, error } = await supabase
    .from("whatsapp_users")
    .select("*")
    .eq("phone", normalized)
    .maybeSingle();

  if (error || !data) return null;
  return {
    id: data.id,
    phone: data.phone,
    user_id: data.user_id,
    state: data.state,
    active_managed_user_id: data.active_managed_user_id,
    managed_user_ids: data.managed_user_ids ?? [],
    last_message_at: data.last_message_at,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

export async function upsertWhatsappUserAsync(
  phone: string,
  data: Partial<
    Omit<FakeWhatsAppUser, "id" | "phone" | "created_at" | "updated_at">
  >
): Promise<FakeWhatsAppUser> {
  if (useFakeDb()) return fake.upsertWhatsappUser(phone, data);

  const normalized = normalizePhone(phone);
  const existing = await getWhatsappUserAsync(phone);
  const supabase = createAdminClient();
  const timestamp = nowIso();

  const record = {
    id: existing?.id ?? newId(),
    phone: normalized,
    user_id: data.user_id ?? existing?.user_id ?? null,
    state: data.state ?? existing?.state ?? "idle",
    active_managed_user_id:
      data.active_managed_user_id ?? existing?.active_managed_user_id ?? null,
    managed_user_ids: data.managed_user_ids ?? existing?.managed_user_ids ?? [],
    last_message_at: data.last_message_at ?? timestamp,
    created_at: existing?.created_at ?? timestamp,
    updated_at: timestamp,
  };

  const { data: row, error } = await supabase
    .from("whatsapp_users")
    .upsert(record, { onConflict: "phone" })
    .select("*")
    .single();

  if (error || !row) {
    throw new Error(
      `Failed to upsert WhatsApp user: ${error?.message ?? "no row"}`
    );
  }

  return {
    id: row.id,
    phone: row.phone,
    user_id: row.user_id,
    state: row.state,
    active_managed_user_id: row.active_managed_user_id,
    managed_user_ids: row.managed_user_ids ?? [],
    last_message_at: row.last_message_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function setWhatsappStateAsync(
  phone: string,
  state: WhatsAppConversationState,
  extra?: Partial<
    Pick<FakeWhatsAppUser, "active_managed_user_id" | "user_id">
  >
): Promise<FakeWhatsAppUser> {
  return upsertWhatsappUserAsync(phone, { state, ...extra });
}

export async function addManagedUserAsync(
  phone: string,
  managedUserId: string
): Promise<FakeWhatsAppUser> {
  const existing = await getWhatsappUserAsync(phone);
  const managed = existing?.managed_user_ids ?? [];
  const next = managed.includes(managedUserId)
    ? managed
    : [...managed, managedUserId];

  return upsertWhatsappUserAsync(phone, {
    managed_user_ids: next,
    active_managed_user_id: managedUserId,
    state: "caregiver_active",
  });
}

// ---------------------------------------------------------------------------
// Write helpers used by the WhatsApp bot (no user cookie in webhook)
// ---------------------------------------------------------------------------

export async function appendFoodItemsAsync(
  userId: string,
  date: string,
  items: FoodItem[]
): Promise<FakeFoodLog> {
  if (useFakeDb()) return fake.appendFoodItems(userId, date, items);

  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("food_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .maybeSingle();

  const merged: FoodItem[] = [...((existing?.items as FoodItem[]) ?? []), ...items];
  const totalCalories = merged.reduce((sum, item) => sum + item.calories, 0);
  const macros = sumFoodLogMacros(merged);

  const { data, error } = await supabase
    .from("food_logs")
    .upsert(
      {
        user_id: userId,
        date,
        items: merged,
        total_calories: totalCalories,
        macros,
      },
      { onConflict: "user_id,date" }
    )
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to append food items: ${error?.message ?? "no row"}`);
  }

  return {
    id: data.id,
    user_id: data.user_id,
    date: data.date,
    items: data.items,
    total_calories: data.total_calories,
    macros: data.macros,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

export async function insertExerciseLogAsync(
  userId: string,
  input: {
    date: string;
    activity: string;
    duration: number;
    caloriesBurned: number;
  }
): Promise<FakeExerciseLog> {
  if (useFakeDb()) return fake.insertExerciseLog(userId, input);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("exercise_logs")
    .insert({
      user_id: userId,
      date: input.date,
      activity: input.activity,
      duration: input.duration,
      calories_burned: input.caloriesBurned,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to insert exercise log: ${error?.message ?? "no row"}`);
  }

  return {
    id: data.id,
    user_id: data.user_id,
    date: data.date,
    activity: data.activity,
    duration: data.duration,
    calories_burned: data.calories_burned,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

export async function listWhatsappUsersForRemindersAsync(): Promise<
  FakeWhatsAppUser[]
> {
  if (useFakeDb()) return fake.listWhatsappUsersForReminders();

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("whatsapp_users")
    .select("*")
    .not("user_id", "is", null);

  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    phone: row.phone,
    user_id: row.user_id,
    state: row.state,
    active_managed_user_id: row.active_managed_user_id,
    managed_user_ids: row.managed_user_ids ?? [],
    last_message_at: row.last_message_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}
