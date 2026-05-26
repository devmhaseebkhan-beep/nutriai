import { getTodayDateString } from "@/lib/date";
import { calculateNutritionTargets } from "@/lib/calculations";
import {
  findRecentNotificationAsync,
  getNotificationPreferencesAsync,
  getProfileByUserIdAsync,
  insertNotificationAsync,
  listExerciseLogsAsync,
  listFoodLogsAsync,
  listProfilesWithNotificationsEnabledAsync,
} from "@/lib/db/repositories-async";
import {
  breakfastReminder,
  dinnerReminder,
  exerciseMissedReminder,
  lunchReminder,
  nearTargetReminder,
  waterReminder,
  weeklyReportReminder,
  type NotificationTemplate,
} from "@/lib/notifications/messages";
import { parseTimeToMinutes } from "@/lib/notifications/preferences";
import { sendWhatsAppText } from "@/lib/whatsapp/client";
import { mapProfileRow } from "@/types/database";
import type {
  FoodItem,
  MealType,
  NotificationChannel,
  NotificationKind,
} from "@/types";

const WAKING_HOURS_START = 8;
const WAKING_HOURS_END = 22;
const REMINDER_WINDOW_MINUTES = 30;

function withinWindow(targetMinutes: number, nowMinutes: number): boolean {
  return Math.abs(nowMinutes - targetMinutes) <= REMINDER_WINDOW_MINUTES;
}

function startOfTodayIso(now: Date): string {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start.toISOString();
}

function hoursAgoIso(now: Date, hours: number): string {
  return new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
}

async function alreadySentToday(
  userId: string,
  kind: NotificationKind,
  now: Date
): Promise<boolean> {
  return Boolean(
    await findRecentNotificationAsync(userId, kind, startOfTodayIso(now))
  );
}

function hasMealLogged(items: FoodItem[], meal: MealType): boolean {
  return items.some((item) => item.meal === meal);
}

interface ScheduledMessage {
  userId: string;
  template: NotificationTemplate;
  channels: NotificationChannel[];
  whatsappNumber: string | null;
}

export interface SchedulerResult {
  processed: number;
  sent: ScheduledMessage[];
  skipped: number;
}

/**
 * Decide notifications for a single user at the given moment.
 * Returns 0..n templates that should be sent NOW.
 */
export async function computeDueNotifications(
  userId: string,
  now: Date = new Date()
): Promise<NotificationTemplate[]> {
  const prefs = await getNotificationPreferencesAsync(userId);
  if (!prefs.enabled || prefs.silentMode) return [];

  const profileRow = await getProfileByUserIdAsync(userId);
  if (!profileRow) return [];

  const profile = mapProfileRow(profileRow);
  const date = getTodayDateString();
  const [foodLogsToday, exerciseToday] = await Promise.all([
    listFoodLogsAsync(userId, date),
    listExerciseLogsAsync(userId, date),
  ]);
  const foodItems = foodLogsToday[0]?.items ?? [];
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const due: NotificationTemplate[] = [];

  // --- Meal reminders -----------------------------------------------------
  const mealChecks: Array<{
    meal: MealType;
    time: string;
    template: NotificationTemplate;
  }> = [
    { meal: "breakfast", time: prefs.breakfastTime, template: breakfastReminder() },
    { meal: "lunch", time: prefs.lunchTime, template: lunchReminder() },
    { meal: "dinner", time: prefs.dinnerTime, template: dinnerReminder() },
  ];

  for (const check of mealChecks) {
    if (!withinWindow(parseTimeToMinutes(check.time), minutesNow)) continue;
    if (hasMealLogged(foodItems, check.meal)) continue;
    if (await alreadySentToday(userId, check.template.kind, now)) continue;
    due.push(check.template);
  }

  // --- Water reminder -----------------------------------------------------
  if (
    prefs.waterIntervalHours > 0 &&
    now.getHours() >= WAKING_HOURS_START &&
    now.getHours() <= WAKING_HOURS_END
  ) {
    const lastWater = await findRecentNotificationAsync(
      userId,
      "water_reminder",
      hoursAgoIso(now, prefs.waterIntervalHours)
    );
    if (!lastWater) {
      due.push(waterReminder());
    }
  }

  // --- Near-target ---------------------------------------------------------
  if (now.getHours() >= 17 && now.getHours() <= 21) {
    const target =
      profile.targetCalories ??
      calculateNutritionTargets({
        age: profile.age,
        gender: profile.gender,
        height: profile.height,
        weight: profile.weight,
        activityLevel: profile.activityLevel,
        goal: profile.goal,
      }).targetCalories;

    const consumed = foodItems.reduce((sum, item) => sum + item.calories, 0);
    const burned = exerciseToday.reduce(
      (sum, log) => sum + log.calories_burned,
      0
    );
    const net = consumed - burned;
    const remaining = target - net;

    if (
      remaining > 0 &&
      remaining <= 300 &&
      !(await alreadySentToday(userId, "near_target", now))
    ) {
      due.push(nearTargetReminder(remaining));
    }
  }

  // --- Exercise missed (morning only) -------------------------------------
  if (now.getHours() >= 9 && now.getHours() <= 11) {
    const recentLogs = (await listExerciseLogsAsync(userId)).slice(0, 7);
    const hasExerciseToday = exerciseToday.length > 0;
    if (
      !hasExerciseToday &&
      !(await alreadySentToday(userId, "exercise_missed", now))
    ) {
      const daysWithoutExercise = countConsecutiveDaysWithoutExercise(
        recentLogs,
        now
      );
      if (daysWithoutExercise >= 2) {
        due.push(exerciseMissedReminder(daysWithoutExercise));
      }
    }
  }

  // --- Weekly report (Sunday 9-10am) --------------------------------------
  if (
    prefs.weeklyReport &&
    now.getDay() === 0 &&
    now.getHours() === 9 &&
    !(await alreadySentToday(userId, "weekly_report", now))
  ) {
    const weeklySummary = await buildWeeklyAggregates(userId, now);
    due.push(
      weeklyReportReminder(
        profile,
        weeklySummary.avgCalories,
        weeklySummary.exerciseMinutes
      )
    );
  }

  return due;
}

function countConsecutiveDaysWithoutExercise(
  logs: Array<{ date: string }>,
  now: Date
): number {
  const today = now.toISOString().split("T")[0];
  const dateSet = new Set(logs.map((log) => log.date));

  let days = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    const key = d.toISOString().split("T")[0];
    if (key === today) continue;
    if (dateSet.has(key)) break;
    days += 1;
  }
  return days;
}

async function buildWeeklyAggregates(userId: string, now: Date) {
  let totalCalories = 0;
  let exerciseMinutes = 0;

  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    const date = d.toISOString().split("T")[0];

    const [foodLogs, exerciseLogs] = await Promise.all([
      listFoodLogsAsync(userId, date),
      listExerciseLogsAsync(userId, date),
    ]);

    if (foodLogs[0]) totalCalories += foodLogs[0].total_calories;
    for (const log of exerciseLogs) {
      exerciseMinutes += log.duration;
    }
  }

  return {
    avgCalories: Math.round(totalCalories / 7),
    exerciseMinutes,
  };
}

/**
 * Process all users with notifications enabled, send + log per channel.
 */
export async function runScheduler(
  now: Date = new Date()
): Promise<SchedulerResult> {
  const profiles = await listProfilesWithNotificationsEnabledAsync();
  const sent: ScheduledMessage[] = [];
  let skipped = 0;

  for (const profile of profiles) {
    const due = await computeDueNotifications(profile.user_id, now);
    if (due.length === 0) {
      skipped += 1;
      continue;
    }

    const prefs = await getNotificationPreferencesAsync(profile.user_id);
    const channels: NotificationChannel[] = [];
    if (prefs.channels.inApp) channels.push("in_app");
    if (prefs.channels.whatsapp && profile.whatsapp_number) {
      channels.push("whatsapp");
    }

    if (channels.length === 0) {
      skipped += 1;
      continue;
    }

    for (const template of due) {
      for (const channel of channels) {
        await insertNotificationAsync({
          userId: profile.user_id,
          kind: template.kind,
          channel,
          title: template.title,
          body: template.body,
        });

        if (channel === "whatsapp" && profile.whatsapp_number) {
          await sendWhatsAppText(
            profile.whatsapp_number,
            `*${template.title}*\n\n${template.body}`
          );
        }
      }

      sent.push({
        userId: profile.user_id,
        template,
        channels,
        whatsappNumber: profile.whatsapp_number,
      });
    }
  }

  return {
    processed: profiles.length,
    sent,
    skipped,
  };
}
