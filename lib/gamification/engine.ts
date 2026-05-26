import {
  awardBadgeIfMissingAsync,
  getProfileByUserIdAsync,
  getStreakAsync,
  insertPointsEntryAsync,
  listBadgesAsync,
  listExerciseLogsAsync,
  listFoodLogsAsync,
  listPointsForUserAsync,
  listWaterLogsForUserAsync,
  listWeightLogsAsync,
  upsertStreakAsync,
} from "@/lib/db/repositories-async";
import { BADGE_CATALOG, POINT_VALUES } from "@/lib/gamification/badges";
import { calculateNutritionTargets } from "@/lib/calculations";
import { mapProfileRow } from "@/types/database";
import type {
  BadgeId,
  GamificationEventKind,
  PointsEntry,
  UserStreak,
} from "@/types";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function toDateOnly(value: string): string {
  return value.slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round(
    (new Date(b).getTime() - new Date(a).getTime()) / ONE_DAY_MS
  );
}

function todayIso(now = new Date()): string {
  return now.toISOString().split("T")[0];
}

// ---------------------------------------------------------------------------
// Streak update
// ---------------------------------------------------------------------------

export async function updateStreakForLog(
  userId: string,
  logDate: string
): Promise<{ streak: UserStreak; bonusAwarded: boolean }> {
  const current = await getStreakAsync(userId);
  const today = toDateOnly(logDate);
  const last = current?.last_log_date ?? null;

  let newStreak = 1;
  if (last) {
    if (last === today) {
      newStreak = current!.current_streak;
    } else {
      const diff = daysBetween(last, today);
      if (diff === 1) newStreak = (current?.current_streak ?? 0) + 1;
      else if (diff <= 0) newStreak = current?.current_streak ?? 1;
      else newStreak = 1;
    }
  }

  const longestStreak = Math.max(current?.longest_streak ?? 0, newStreak);
  const updated = await upsertStreakAsync(userId, {
    currentStreak: newStreak,
    longestStreak,
    lastLogDate: today,
  });

  const bonusAwarded =
    newStreak > 0 &&
    newStreak % 7 === 0 &&
    newStreak !== (current?.current_streak ?? 0);

  return {
    streak: {
      userId: updated.user_id,
      currentStreak: updated.current_streak,
      longestStreak: updated.longest_streak,
      lastLogDate: updated.last_log_date,
      updatedAt: updated.updated_at,
    },
    bonusAwarded,
  };
}

// ---------------------------------------------------------------------------
// Badge checks
// ---------------------------------------------------------------------------

async function caloriesForDate(userId: string, date: string): Promise<number> {
  const log = (await listFoodLogsAsync(userId, date))[0];
  return log?.total_calories ?? 0;
}

async function userTargetCalories(userId: string): Promise<number | null> {
  const row = await getProfileByUserIdAsync(userId);
  if (!row) return null;
  const profile = mapProfileRow(row);
  if (profile.targetCalories) return profile.targetCalories;
  return calculateNutritionTargets({
    age: profile.age,
    gender: profile.gender,
    height: profile.height,
    weight: profile.weight,
    activityLevel: profile.activityLevel,
    goal: profile.goal,
  }).targetCalories;
}

function isCalorieDayOnTarget(consumed: number, target: number): boolean {
  if (target <= 0) return false;
  const diff = Math.abs(consumed - target);
  return diff <= target * 0.1;
}

async function countCalorieTargetDays(
  userId: string,
  days: number
): Promise<number> {
  const target = await userTargetCalories(userId);
  if (!target) return 0;

  let streak = 0;
  for (let offset = 0; offset < days; offset += 1) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const date = d.toISOString().split("T")[0];
    const consumed = await caloriesForDate(userId, date);
    if (consumed === 0) return streak;
    if (isCalorieDayOnTarget(consumed, target)) streak += 1;
    else return streak;
  }
  return streak;
}

async function exerciseDaysInLastWeek(userId: string): Promise<number> {
  const logs = await listExerciseLogsAsync(userId);
  const dates = new Set<string>();
  for (const log of logs) {
    if (daysBetween(log.date, todayIso()) <= 6) {
      dates.add(log.date);
    }
  }
  return dates.size;
}

async function consecutiveWaterDays(userId: string): Promise<number> {
  const logs = await listWaterLogsForUserAsync(userId);
  const dateSet = new Set(
    logs.filter((log) => log.glasses > 0).map((log) => log.date)
  );

  let streak = 0;
  for (let offset = 0; offset < 30; offset += 1) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const key = d.toISOString().split("T")[0];
    if (dateSet.has(key)) streak += 1;
    else break;
  }
  return streak;
}

async function lostFirstKg(userId: string): Promise<boolean> {
  const logs = await listWeightLogsAsync(userId);
  if (logs.length < 2) return false;
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const start = sorted[0].weight;
  const latest = sorted[sorted.length - 1].weight;
  return start - latest >= 1;
}

interface BadgeCheckContext {
  userId: string;
  kind: GamificationEventKind;
  streak: UserStreak;
}

async function checkBadges(context: BadgeCheckContext): Promise<BadgeId[]> {
  const awards: BadgeId[] = [];
  const earnedRows = await listBadgesAsync(context.userId);
  const earned = new Set(earnedRows.map((entry) => entry.badge_id));

  function tryAward(id: BadgeId, condition: boolean) {
    if (condition && !earned.has(id)) {
      awards.push(id);
      earned.add(id);
    }
  }

  if (context.kind === "food_log") {
    const totalFoodLogs = (await listFoodLogsAsync(context.userId)).length;
    tryAward("pehla_qadam", totalFoodLogs >= 1);
  }

  tryAward("hafte_ki_aag", context.streak.currentStreak >= 7);
  tryAward("teen_hafte", context.streak.currentStreak >= 21);

  if (context.kind === "food_log" || context.kind === "calorie_target_hit") {
    tryAward(
      "target_pe",
      (await countCalorieTargetDays(context.userId, 5)) >= 5
    );
  }

  if (context.kind === "exercise_log") {
    tryAward(
      "active_banda",
      (await exerciseDaysInLastWeek(context.userId)) >= 5
    );
  }

  if (context.kind === "weight_log") {
    tryAward("pehla_kg", await lostFirstKg(context.userId));
  }

  if (context.kind === "water_log") {
    tryAward("paani_wala", (await consecutiveWaterDays(context.userId)) >= 7);
  }

  return awards;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface AwardEventInput {
  userId: string;
  kind: GamificationEventKind;
  date?: string;
  metadata?: Record<string, unknown>;
}

export interface AwardEventResult {
  streak: UserStreak;
  pointsAwarded: number;
  badgesAwarded: Array<{
    id: BadgeId;
    emoji: string;
    nameEn: string;
    nameUr: string;
    points: number;
  }>;
}

export async function awardEvent(
  input: AwardEventInput
): Promise<AwardEventResult> {
  const eventDate = input.date ?? todayIso();
  const { streak, bonusAwarded } = await updateStreakForLog(
    input.userId,
    eventDate
  );

  const basePoints = POINT_VALUES[input.kind] ?? 0;
  if (basePoints > 0) {
    await insertPointsEntryAsync({
      userId: input.userId,
      kind: input.kind,
      points: basePoints,
      metadata: input.metadata ?? null,
    });
  }

  if (bonusAwarded) {
    await insertPointsEntryAsync({
      userId: input.userId,
      kind: "streak_bonus",
      points: POINT_VALUES.streak_bonus,
      metadata: { streakDays: streak.currentStreak },
    });
  }

  if (input.kind === "food_log") {
    const target = await userTargetCalories(input.userId);
    if (
      target &&
      isCalorieDayOnTarget(
        await caloriesForDate(input.userId, eventDate),
        target
      )
    ) {
      const recent = await listPointsForUserAsync(input.userId);
      const already = recent.some(
        (entry) =>
          entry.kind === "calorie_target_hit" &&
          entry.metadata &&
          (entry.metadata as { date?: string }).date === eventDate
      );
      if (!already) {
        await insertPointsEntryAsync({
          userId: input.userId,
          kind: "calorie_target_hit",
          points: POINT_VALUES.calorie_target_hit,
          metadata: { date: eventDate },
        });
      }
    }
  }

  const awarded = await checkBadges({
    userId: input.userId,
    kind: input.kind,
    streak,
  });

  const badgesAwarded: AwardEventResult["badgesAwarded"] = [];
  for (const badgeId of awarded) {
    const def = BADGE_CATALOG[badgeId];
    await awardBadgeIfMissingAsync(input.userId, badgeId);
    if (def.points > 0) {
      await insertPointsEntryAsync({
        userId: input.userId,
        kind: "streak_bonus",
        points: def.points,
        metadata: { badgeId },
      });
    }
    badgesAwarded.push({
      id: def.id,
      emoji: def.emoji,
      nameEn: def.nameEn,
      nameUr: def.nameUr,
      points: def.points,
    });
  }

  const totalPoints =
    basePoints +
    (bonusAwarded ? POINT_VALUES.streak_bonus : 0) +
    badgesAwarded.reduce((sum, b) => sum + b.points, 0);

  return {
    streak,
    pointsAwarded: totalPoints,
    badgesAwarded,
  };
}

export function toPointsEntry(row: {
  id: string;
  user_id: string;
  kind: GamificationEventKind;
  points: number;
  metadata: Record<string, unknown> | null;
  awarded_at: string;
}): PointsEntry {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    points: row.points,
    metadata: row.metadata ?? undefined,
    awardedAt: row.awarded_at,
  };
}
