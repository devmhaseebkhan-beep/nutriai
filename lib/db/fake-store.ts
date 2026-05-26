import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type {
  ActivityLevel,
  BadgeId,
  FoodItem,
  GamificationEventKind,
  Gender,
  Goal,
  Macros,
  NotificationChannel,
  NotificationKind,
  NotificationPreferences,
} from "@/types";
import { getFakeDbPath } from "@/lib/db/config";

export interface FakeUser {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface FakeProfile {
  id: string;
  user_id: string;
  name: string | null;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activity_level: ActivityLevel;
  goal: Goal;
  target_weight: number | null;
  timeline_weeks: number | null;
  bmr: number | null;
  tdee: number | null;
  target_calories: number | null;
  macros: Macros | null;
  onboarding_completed: boolean;
  nutriai_code: string | null;
  whatsapp_number: string | null;
  notification_preferences: NotificationPreferences | null;
  created_at: string;
  updated_at: string;
}

export interface FakeNotification {
  id: string;
  user_id: string;
  kind: NotificationKind;
  channel: NotificationChannel;
  title: string;
  body: string;
  sent_at: string;
  read: boolean;
}

export interface FakeStreak {
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_log_date: string | null;
  updated_at: string;
}

export interface FakeUserBadge {
  id: string;
  user_id: string;
  badge_id: BadgeId;
  awarded_at: string;
}

export interface FakePointsEntry {
  id: string;
  user_id: string;
  kind: GamificationEventKind;
  points: number;
  metadata: Record<string, unknown> | null;
  awarded_at: string;
}

export type WhatsAppConversationState =
  | "idle"
  | "awaiting_mode"
  | "awaiting_family_code"
  | "caregiver_active";

export interface FakeWhatsAppUser {
  id: string;
  phone: string;
  user_id: string | null;
  state: WhatsAppConversationState;
  active_managed_user_id: string | null;
  managed_user_ids: string[];
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface FakeFoodLog {
  id: string;
  user_id: string;
  date: string;
  items: FoodItem[];
  total_calories: number;
  macros: Macros;
  created_at: string;
  updated_at: string;
}

export interface FakeExerciseLog {
  id: string;
  user_id: string;
  date: string;
  activity: string;
  duration: number;
  calories_burned: number;
  created_at: string;
  updated_at: string;
}

export interface FakeWeightLog {
  id: string;
  user_id: string;
  date: string;
  weight: number;
  created_at: string;
  updated_at: string;
}

export interface FakeWaterLog {
  id: string;
  user_id: string;
  date: string;
  glasses: number;
  created_at: string;
  updated_at: string;
}

export interface FakeFamilyMember {
  id: string;
  caregiver_id: string;
  name: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activity_level: ActivityLevel;
  goal: Goal;
  relationship: string | null;
  created_at: string;
  updated_at: string;
}

export interface FakeDbData {
  users: FakeUser[];
  profiles: FakeProfile[];
  foodLogs: FakeFoodLog[];
  exerciseLogs: FakeExerciseLog[];
  weightLogs: FakeWeightLog[];
  waterLogs: FakeWaterLog[];
  familyMembers: FakeFamilyMember[];
  whatsappUsers: FakeWhatsAppUser[];
  notifications: FakeNotification[];
  streaks: FakeStreak[];
  badges: FakeUserBadge[];
  pointsLedger: FakePointsEntry[];
}

function defaultStore(): FakeDbData {
  return {
    users: [],
    profiles: [],
    foodLogs: [],
    exerciseLogs: [],
    weightLogs: [],
    waterLogs: [],
    familyMembers: [],
    whatsappUsers: [],
    notifications: [],
    streaks: [],
    badges: [],
    pointsLedger: [],
  };
}

export function generateNutriaiCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function storePath() {
  return resolve(process.cwd(), getFakeDbPath());
}

export function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

export function readFakeDb(): FakeDbData {
  const path = storePath();

  if (!existsSync(path)) {
    return defaultStore();
  }

  try {
    const raw = readFileSync(path, "utf8");
    const parsed = JSON.parse(raw);
    return {
      ...defaultStore(),
      ...parsed,
      waterLogs: parsed.waterLogs ?? [],
      whatsappUsers: parsed.whatsappUsers ?? [],
      notifications: parsed.notifications ?? [],
      streaks: parsed.streaks ?? [],
      badges: parsed.badges ?? [],
      pointsLedger: parsed.pointsLedger ?? [],
    };
  } catch {
    return defaultStore();
  }
}

export function writeFakeDb(data: FakeDbData): void {
  const path = storePath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2), "utf8");
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return randomUUID();
}

export function createDefaultProfile(userId: string): FakeProfile {
  const timestamp = nowIso();
  return {
    id: newId(),
    user_id: userId,
    name: null,
    age: 25,
    gender: "other",
    height: 170,
    weight: 70,
    activity_level: "moderate",
    goal: "maintain",
    target_weight: null,
    timeline_weeks: null,
    bmr: null,
    tdee: null,
    target_calories: null,
    macros: null,
    onboarding_completed: false,
    nutriai_code: generateNutriaiCode(),
    whatsapp_number: null,
    notification_preferences: null,
    created_at: timestamp,
    updated_at: timestamp,
  };
}
