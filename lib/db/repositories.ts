import type {
  ActivityLevel,
  BadgeId,
  FoodItem,
  GamificationEventKind,
  Gender,
  Goal,
  Macros,
  MealType,
  NotificationChannel,
  NotificationKind,
  NotificationPreferences,
} from "@/types";
import {
  createDefaultProfile,
  generateNutriaiCode,
  hashPassword,
  newId,
  nowIso,
  readFakeDb,
  writeFakeDb,
  type FakeExerciseLog,
  type FakeFamilyMember,
  type FakeFoodLog,
  type FakeNotification,
  type FakePointsEntry,
  type FakeProfile,
  type FakeStreak,
  type FakeUser,
  type FakeUserBadge,
  type FakeWaterLog,
  type FakeWeightLog,
  type FakeWhatsAppUser,
  type WhatsAppConversationState,
} from "@/lib/db/fake-store";
import { sumFoodLogMacros } from "@/lib/calculations";
import { mergePreferences } from "@/lib/notifications/preferences";

export function findUserByEmail(email: string): FakeUser | undefined {
  const db = readFakeDb();
  return db.users.find(
    (user) => user.email.toLowerCase() === email.toLowerCase()
  );
}

export function findUserById(userId: string): FakeUser | undefined {
  const db = readFakeDb();
  return db.users.find((user) => user.id === userId);
}

export function verifyUserPassword(user: FakeUser, password: string): boolean {
  return user.passwordHash === hashPassword(password);
}

export function createFakeUser(email: string, password: string): FakeUser {
  const db = readFakeDb();
  const user: FakeUser = {
    id: newId(),
    email: email.toLowerCase(),
    passwordHash: hashPassword(password),
    createdAt: nowIso(),
  };

  db.users.push(user);
  db.profiles.push(createDefaultProfile(user.id));
  writeFakeDb(db);
  return user;
}

export function getProfileByUserId(userId: string): FakeProfile | null {
  const db = readFakeDb();
  return db.profiles.find((profile) => profile.user_id === userId) ?? null;
}

export function upsertProfile(
  userId: string,
  data: {
    name?: string;
    age: number;
    gender: Gender;
    height: number;
    weight: number;
    activityLevel: ActivityLevel;
    goal: Goal;
    targetWeight?: number;
    timelineWeeks?: number;
    bmr?: number;
    tdee?: number;
    targetCalories?: number;
    macros?: Macros;
    onboardingCompleted?: boolean;
  }
): FakeProfile {
  const db = readFakeDb();
  const timestamp = nowIso();
  const existingIndex = db.profiles.findIndex(
    (profile) => profile.user_id === userId
  );
  const existing = existingIndex >= 0 ? db.profiles[existingIndex] : null;

  const profile: FakeProfile = {
    id: existing?.id ?? newId(),
    user_id: userId,
    name: data.name ?? existing?.name ?? null,
    age: data.age,
    gender: data.gender,
    height: data.height,
    weight: data.weight,
    activity_level: data.activityLevel,
    goal: data.goal,
    target_weight: data.targetWeight ?? existing?.target_weight ?? null,
    timeline_weeks: data.timelineWeeks ?? existing?.timeline_weeks ?? null,
    bmr: data.bmr ?? existing?.bmr ?? null,
    tdee: data.tdee ?? existing?.tdee ?? null,
    target_calories: data.targetCalories ?? existing?.target_calories ?? null,
    macros: data.macros ?? existing?.macros ?? null,
    onboarding_completed: data.onboardingCompleted ?? true,
    nutriai_code: existing?.nutriai_code ?? generateNutriaiCode(),
    whatsapp_number: existing?.whatsapp_number ?? null,
    notification_preferences: existing?.notification_preferences ?? null,
    created_at: existing?.created_at ?? timestamp,
    updated_at: timestamp,
  };

  if (existingIndex >= 0) {
    db.profiles[existingIndex] = profile;
  } else {
    db.profiles.push(profile);
  }

  writeFakeDb(db);
  return profile;
}

export function updateProfileWeight(
  userId: string,
  weight: number
): FakeProfile | null {
  const db = readFakeDb();
  const profile = db.profiles.find((item) => item.user_id === userId);
  if (!profile) return null;

  profile.weight = weight;
  profile.updated_at = nowIso();
  writeFakeDb(db);
  return profile;
}

export function listFoodLogs(userId: string, date?: string): FakeFoodLog[] {
  const db = readFakeDb();
  return db.foodLogs
    .filter(
      (log) => log.user_id === userId && (!date || log.date === date)
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function upsertFoodLog(
  userId: string,
  date: string,
  items: FoodItem[],
  totalCalories: number,
  macros: Macros
): FakeFoodLog {
  const db = readFakeDb();
  const timestamp = nowIso();
  const existingIndex = db.foodLogs.findIndex(
    (log) => log.user_id === userId && log.date === date
  );

  const log: FakeFoodLog = {
    id: existingIndex >= 0 ? db.foodLogs[existingIndex].id : newId(),
    user_id: userId,
    date,
    items,
    total_calories: totalCalories,
    macros,
    created_at:
      existingIndex >= 0 ? db.foodLogs[existingIndex].created_at : timestamp,
    updated_at: timestamp,
  };

  if (existingIndex >= 0) {
    db.foodLogs[existingIndex] = log;
  } else {
    db.foodLogs.push(log);
  }

  writeFakeDb(db);
  return log;
}

export function appendFoodItems(
  userId: string,
  date: string,
  items: FoodItem[]
): FakeFoodLog {
  const existing = listFoodLogs(userId, date)[0];
  const mergedItems = [...(existing?.items ?? []), ...items];
  const totalCalories = mergedItems.reduce((sum, item) => sum + item.calories, 0);
  const macros = sumFoodLogMacros(mergedItems);
  return upsertFoodLog(userId, date, mergedItems, totalCalories, macros);
}

export function listExerciseLogs(
  userId: string,
  date?: string
): FakeExerciseLog[] {
  const db = readFakeDb();
  return db.exerciseLogs
    .filter(
      (log) => log.user_id === userId && (!date || log.date === date)
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function insertExerciseLog(
  userId: string,
  data: {
    date: string;
    activity: string;
    duration: number;
    caloriesBurned: number;
  }
): FakeExerciseLog {
  const db = readFakeDb();
  const timestamp = nowIso();
  const log: FakeExerciseLog = {
    id: newId(),
    user_id: userId,
    date: data.date,
    activity: data.activity,
    duration: data.duration,
    calories_burned: data.caloriesBurned,
    created_at: timestamp,
    updated_at: timestamp,
  };

  db.exerciseLogs.push(log);
  writeFakeDb(db);
  return log;
}

export function listWeightLogs(
  userId: string,
  date?: string
): FakeWeightLog[] {
  const db = readFakeDb();
  return db.weightLogs
    .filter(
      (log) => log.user_id === userId && (!date || log.date === date)
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function upsertWeightLog(
  userId: string,
  date: string,
  weight: number
): FakeWeightLog {
  const db = readFakeDb();
  const timestamp = nowIso();
  const existingIndex = db.weightLogs.findIndex(
    (log) => log.user_id === userId && log.date === date
  );

  const log: FakeWeightLog = {
    id: existingIndex >= 0 ? db.weightLogs[existingIndex].id : newId(),
    user_id: userId,
    date,
    weight,
    created_at:
      existingIndex >= 0 ? db.weightLogs[existingIndex].created_at : timestamp,
    updated_at: timestamp,
  };

  if (existingIndex >= 0) {
    db.weightLogs[existingIndex] = log;
  } else {
    db.weightLogs.push(log);
  }

  writeFakeDb(db);
  updateProfileWeight(userId, weight);
  return log;
}

export function getWaterLog(userId: string, date: string): FakeWaterLog | null {
  const db = readFakeDb();
  return (
    db.waterLogs?.find((log) => log.user_id === userId && log.date === date) ??
    null
  );
}

export function incrementWaterGlass(userId: string, date: string): FakeWaterLog {
  const db = readFakeDb();
  const timestamp = nowIso();
  const existingIndex = (db.waterLogs ?? []).findIndex(
    (log) => log.user_id === userId && log.date === date
  );

  if (!db.waterLogs) db.waterLogs = [];

  const glasses =
    existingIndex >= 0 ? db.waterLogs[existingIndex].glasses + 1 : 1;

  const log: FakeWaterLog = {
    id: existingIndex >= 0 ? db.waterLogs[existingIndex].id : newId(),
    user_id: userId,
    date,
    glasses,
    created_at:
      existingIndex >= 0 ? db.waterLogs[existingIndex].created_at : timestamp,
    updated_at: timestamp,
  };

  if (existingIndex >= 0) {
    db.waterLogs[existingIndex] = log;
  } else {
    db.waterLogs.push(log);
  }

  writeFakeDb(db);
  return log;
}

export function listFamilyMembers(caregiverId: string): FakeFamilyMember[] {
  const db = readFakeDb();
  return db.familyMembers
    .filter((member) => member.caregiver_id === caregiverId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function insertFamilyMember(
  caregiverId: string,
  data: {
    name: string;
    age: number;
    gender: Gender;
    height: number;
    weight: number;
    activityLevel: ActivityLevel;
    goal: Goal;
    relationship?: string;
  }
): FakeFamilyMember {
  const db = readFakeDb();
  const timestamp = nowIso();
  const member: FakeFamilyMember = {
    id: newId(),
    caregiver_id: caregiverId,
    name: data.name,
    age: data.age,
    gender: data.gender,
    height: data.height,
    weight: data.weight,
    activity_level: data.activityLevel,
    goal: data.goal,
    relationship: data.relationship ?? null,
    created_at: timestamp,
    updated_at: timestamp,
  };

  db.familyMembers.push(member);
  writeFakeDb(db);
  return member;
}

export function getProfileByNutriaiCode(code: string): FakeProfile | null {
  const db = readFakeDb();
  return db.profiles.find((profile) => profile.nutriai_code === code) ?? null;
}

export function setProfileWhatsappNumber(userId: string, phone: string): void {
  const db = readFakeDb();
  const profile = db.profiles.find((item) => item.user_id === userId);
  if (!profile) return;
  profile.whatsapp_number = phone;
  profile.updated_at = nowIso();
  writeFakeDb(db);
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

export function getWhatsappUser(phone: string): FakeWhatsAppUser | null {
  const db = readFakeDb();
  const normalized = normalizePhone(phone);
  return (
    db.whatsappUsers.find((user) => normalizePhone(user.phone) === normalized) ??
    null
  );
}

export function upsertWhatsappUser(
  phone: string,
  data: Partial<Omit<FakeWhatsAppUser, "id" | "phone" | "created_at" | "updated_at">>
): FakeWhatsAppUser {
  const db = readFakeDb();
  const normalized = normalizePhone(phone);
  const timestamp = nowIso();
  const existingIndex = db.whatsappUsers.findIndex(
    (user) => normalizePhone(user.phone) === normalized
  );
  const existing = existingIndex >= 0 ? db.whatsappUsers[existingIndex] : null;

  const record: FakeWhatsAppUser = {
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

  if (existingIndex >= 0) {
    db.whatsappUsers[existingIndex] = record;
  } else {
    db.whatsappUsers.push(record);
  }

  writeFakeDb(db);
  return record;
}

export function setWhatsappState(
  phone: string,
  state: WhatsAppConversationState,
  extra?: Partial<Pick<FakeWhatsAppUser, "active_managed_user_id" | "user_id">>
): FakeWhatsAppUser {
  return upsertWhatsappUser(phone, {
    state,
    ...extra,
  });
}

export function addManagedUser(phone: string, managedUserId: string): FakeWhatsAppUser {
  const existing = getWhatsappUser(phone);
  const managed = existing?.managed_user_ids ?? [];
  const next = managed.includes(managedUserId) ? managed : [...managed, managedUserId];

  return upsertWhatsappUser(phone, {
    managed_user_ids: next,
    active_managed_user_id: managedUserId,
    state: "caregiver_active",
  });
}

export function listWhatsappUsersForReminders(): FakeWhatsAppUser[] {
  const db = readFakeDb();
  return db.whatsappUsers.filter((user) => user.user_id !== null);
}

export function ensureProfileHasNutriaiCode(userId: string): string | null {
  const db = readFakeDb();
  const profile = db.profiles.find((item) => item.user_id === userId);
  if (!profile) return null;
  if (!profile.nutriai_code) {
    profile.nutriai_code = generateNutriaiCode();
    profile.updated_at = nowIso();
    writeFakeDb(db);
  }
  return profile.nutriai_code;
}

// ---------------------------------------------------------------------------
// Notification preferences + log
// ---------------------------------------------------------------------------

export function getNotificationPreferences(userId: string): NotificationPreferences {
  const profile = getProfileByUserId(userId);
  return mergePreferences(profile?.notification_preferences);
}

export function updateNotificationPreferences(
  userId: string,
  preferences: NotificationPreferences
): NotificationPreferences {
  const db = readFakeDb();
  const profile = db.profiles.find((item) => item.user_id === userId);
  if (!profile) return mergePreferences(preferences);

  profile.notification_preferences = mergePreferences(preferences);
  profile.updated_at = nowIso();
  writeFakeDb(db);
  return profile.notification_preferences;
}

export function listProfilesWithNotificationsEnabled(): FakeProfile[] {
  const db = readFakeDb();
  return db.profiles.filter((profile) => {
    const prefs = mergePreferences(profile.notification_preferences);
    return prefs.enabled && !prefs.silentMode;
  });
}

export function getNotificationsForUser(
  userId: string,
  limit = 30
): FakeNotification[] {
  const db = readFakeDb();
  return db.notifications
    .filter((entry) => entry.user_id === userId)
    .sort((a, b) => b.sent_at.localeCompare(a.sent_at))
    .slice(0, limit);
}

export function findRecentNotification(
  userId: string,
  kind: NotificationKind,
  sinceIso: string
): FakeNotification | null {
  const db = readFakeDb();
  return (
    db.notifications.find(
      (entry) =>
        entry.user_id === userId &&
        entry.kind === kind &&
        entry.sent_at >= sinceIso
    ) ?? null
  );
}

export function insertNotification(data: {
  userId: string;
  kind: NotificationKind;
  channel: NotificationChannel;
  title: string;
  body: string;
}): FakeNotification {
  const db = readFakeDb();
  const entry: FakeNotification = {
    id: newId(),
    user_id: data.userId,
    kind: data.kind,
    channel: data.channel,
    title: data.title,
    body: data.body,
    sent_at: nowIso(),
    read: false,
  };
  db.notifications.push(entry);
  writeFakeDb(db);
  return entry;
}

export function markNotificationsRead(userId: string, ids?: string[]): number {
  const db = readFakeDb();
  let count = 0;
  for (const entry of db.notifications) {
    if (entry.user_id !== userId || entry.read) continue;
    if (ids && !ids.includes(entry.id)) continue;
    entry.read = true;
    count += 1;
  }
  if (count > 0) writeFakeDb(db);
  return count;
}

// ---------------------------------------------------------------------------
// Gamification: streaks, badges, points
// ---------------------------------------------------------------------------

export function listWaterLogsForUser(userId: string): FakeWaterLog[] {
  const db = readFakeDb();
  return (db.waterLogs ?? []).filter((log) => log.user_id === userId);
}

export function getStreak(userId: string): FakeStreak | null {
  const db = readFakeDb();
  return db.streaks.find((entry) => entry.user_id === userId) ?? null;
}

export function upsertStreak(
  userId: string,
  data: {
    currentStreak: number;
    longestStreak: number;
    lastLogDate: string | null;
  }
): FakeStreak {
  const db = readFakeDb();
  const index = db.streaks.findIndex((entry) => entry.user_id === userId);
  const record: FakeStreak = {
    user_id: userId,
    current_streak: data.currentStreak,
    longest_streak: data.longestStreak,
    last_log_date: data.lastLogDate,
    updated_at: nowIso(),
  };

  if (index >= 0) {
    db.streaks[index] = record;
  } else {
    db.streaks.push(record);
  }

  writeFakeDb(db);
  return record;
}

export function listBadges(userId: string): FakeUserBadge[] {
  const db = readFakeDb();
  return db.badges
    .filter((entry) => entry.user_id === userId)
    .sort((a, b) => b.awarded_at.localeCompare(a.awarded_at));
}

export function awardBadgeIfMissing(
  userId: string,
  badgeId: BadgeId
): FakeUserBadge | null {
  const db = readFakeDb();
  const exists = db.badges.find(
    (entry) => entry.user_id === userId && entry.badge_id === badgeId
  );
  if (exists) return exists;

  const record: FakeUserBadge = {
    id: newId(),
    user_id: userId,
    badge_id: badgeId,
    awarded_at: nowIso(),
  };
  db.badges.push(record);
  writeFakeDb(db);
  return record;
}

export function listPointsForUser(userId: string): FakePointsEntry[] {
  const db = readFakeDb();
  return db.pointsLedger
    .filter((entry) => entry.user_id === userId)
    .sort((a, b) => b.awarded_at.localeCompare(a.awarded_at));
}

export function insertPointsEntry(data: {
  userId: string;
  kind: GamificationEventKind;
  points: number;
  metadata?: Record<string, unknown> | null;
}): FakePointsEntry {
  const db = readFakeDb();
  const entry: FakePointsEntry = {
    id: newId(),
    user_id: data.userId,
    kind: data.kind,
    points: data.points,
    metadata: data.metadata ?? null,
    awarded_at: nowIso(),
  };
  db.pointsLedger.push(entry);
  writeFakeDb(db);
  return entry;
}

export function sumPointsForUser(userId: string, sinceIso?: string): number {
  const db = readFakeDb();
  return db.pointsLedger
    .filter(
      (entry) =>
        entry.user_id === userId && (!sinceIso || entry.awarded_at >= sinceIso)
    )
    .reduce((sum, entry) => sum + entry.points, 0);
}

export function leaderboardWeekly(limit = 20): Array<{
  userId: string;
  name: string;
  points: number;
}> {
  const db = readFakeDb();
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const totals = new Map<string, number>();
  for (const entry of db.pointsLedger) {
    if (entry.awarded_at < since) continue;
    totals.set(entry.user_id, (totals.get(entry.user_id) ?? 0) + entry.points);
  }

  return Array.from(totals.entries())
    .map(([userId, points]) => {
      const profile = db.profiles.find((p) => p.user_id === userId);
      return {
        userId,
        name: profile?.name ?? "Anonymous",
        points,
      };
    })
    .sort((a, b) => b.points - a.points)
    .slice(0, limit);
}

export function seedFakeDbDemoUser(): void {
  const db = readFakeDb();
  if (db.users.length > 0) return;

  const user = createFakeUser("demo@nutriai.pk", "password123");
  upsertProfile(user.id, {
    age: 28,
    gender: "male",
    height: 175,
    weight: 78,
    activityLevel: "moderate",
    goal: "lose_weight",
    onboardingCompleted: true,
  });
}
