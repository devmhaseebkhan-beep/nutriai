import type {
  DashboardSummary,
  ExerciseLog,
  FoodItem,
  Macros,
  MealType,
  UserProfile,
} from "@/types";
import { calculateNutritionTargets } from "@/lib/calculations";
import {
  getProfileByUserId,
  getWaterLog,
  listExerciseLogs,
  listFoodLogs,
  listWeightLogs,
} from "@/lib/db/repositories";
import { mapProfileRow, mapExerciseLogRow } from "@/types/database";

import { getTodayDateString } from "@/lib/date";

function emptyMeals(): Record<MealType, FoodItem[]> {
  return { breakfast: [], lunch: [], dinner: [], snacks: [] };
}

function groupItemsByMeal(items: FoodItem[]): Record<MealType, FoodItem[]> {
  const meals = emptyMeals();
  for (const item of items) {
    const meal = item.meal ?? "snacks";
    meals[meal].push(item);
  }
  return meals;
}

function buildWeightTrend(
  weightLogs: Array<{ date: string; weight: number }>,
  fallbackWeight: number
): DashboardSummary["weightTrend"] {
  const trend: DashboardSummary["weightTrend"] = [];

  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    const label = date.toLocaleDateString("en-PK", { weekday: "short" });
    const log = weightLogs.find((entry) => entry.date === dateStr);
    const previous = [...weightLogs]
      .filter((entry) => entry.date <= dateStr)
      .sort((a, b) => b.date.localeCompare(a.date))[0];

    trend.push({
      date: dateStr,
      label,
      weight: log?.weight ?? previous?.weight ?? fallbackWeight,
    });
  }

  return trend;
}

export function buildDashboardFromProfile(
  profile: UserProfile,
  date: string,
  foodItems: FoodItem[],
  exerciseLogs: ExerciseLog[],
  waterGlasses: number,
  weightLogs: Array<{ date: string; weight: number }>
): DashboardSummary {
  const targets =
    profile.targetCalories && profile.macros
      ? {
          targetCalories: profile.targetCalories,
          macros: profile.macros,
        }
      : calculateNutritionTargets({
          age: profile.age,
          gender: profile.gender,
          height: profile.height,
          weight: profile.weight,
          activityLevel: profile.activityLevel,
          goal: profile.goal,
        });

  const caloriesConsumed = foodItems.reduce((sum, item) => sum + item.calories, 0);
  const macrosConsumed = foodItems.reduce(
    (totals, item) => ({
      protein: totals.protein + item.protein,
      carbs: totals.carbs + item.carbs,
      fat: totals.fat + item.fat,
    }),
    { protein: 0, carbs: 0, fat: 0 }
  );

  const caloriesBurned = exerciseLogs.reduce(
    (sum, log) => sum + log.caloriesBurned,
    0
  );
  const exerciseDurationMinutes = exerciseLogs.reduce(
    (sum, log) => sum + log.duration,
    0
  );

  return {
    date,
    caloriesConsumed,
    caloriesTarget: targets.targetCalories,
    caloriesBurned,
    netCalories: caloriesConsumed - caloriesBurned,
    waterGlasses,
    waterTarget: 8,
    macrosConsumed,
    macrosTarget: targets.macros,
    meals: groupItemsByMeal(foodItems),
    weightTrend: buildWeightTrend(weightLogs, profile.weight),
    exerciseLogs,
    exerciseDurationMinutes,
  };
}

export function getFakeDashboardSummary(userId: string, date?: string): {
  profile: UserProfile;
  summary: DashboardSummary;
} | null {
  const profileRow = getProfileByUserId(userId);
  if (!profileRow) return null;

  const profile = mapProfileRow(profileRow);
  const targetDate = date ?? getTodayDateString();
  const foodLog = listFoodLogs(userId, targetDate)[0];
  const exerciseLogs = listExerciseLogs(userId, targetDate).map(mapExerciseLogRow);
  const waterLog = getWaterLog(userId, targetDate);
  const weightLogs = listWeightLogs(userId).map((log) => ({
    date: log.date,
    weight: log.weight,
  }));

  const summary = buildDashboardFromProfile(
    profile,
    targetDate,
    foodLog?.items ?? [],
    exerciseLogs,
    waterLog?.glasses ?? 0,
    weightLogs
  );

  return { profile, summary };
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

async function buildSupabaseDashboard(
  supabase: SupabaseClient<Database>,
  userId: string,
  date?: string
): Promise<{ profile: UserProfile; summary: DashboardSummary } | null> {
  const targetDate = date ?? getTodayDateString();

  const { data: profileRow, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (profileError || !profileRow) return null;
  const profile = mapProfileRow(profileRow);

  const [foodRes, exerciseRes, weightRes, waterRes] = await Promise.all([
    supabase
      .from("food_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("date", targetDate)
      .maybeSingle(),
    supabase
      .from("exercise_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("date", targetDate),
    supabase
      .from("weight_logs")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(30),
    supabase
      .from("water_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("date", targetDate)
      .maybeSingle(),
  ]);

  const foodItems = (foodRes.data?.items as FoodItem[] | undefined) ?? [];
  const exerciseLogs = (exerciseRes.data ?? []).map(mapExerciseLogRow);
  const waterGlasses = waterRes.data?.glasses ?? 0;
  const weightLogs = (weightRes.data ?? []).map((log) => ({
    date: log.date,
    weight: log.weight,
  }));

  const summary = buildDashboardFromProfile(
    profile,
    targetDate,
    foodItems,
    exerciseLogs,
    waterGlasses,
    weightLogs
  );

  return { profile, summary };
}

export async function getSupabaseDashboardSummary(
  userId: string,
  date?: string
): Promise<{ profile: UserProfile; summary: DashboardSummary } | null> {
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  return buildSupabaseDashboard(supabase, userId, date);
}

export async function getDashboardSummaryAdmin(
  userId: string,
  date?: string
): Promise<{ profile: UserProfile; summary: DashboardSummary } | null> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const supabase = createAdminClient();
  return buildSupabaseDashboard(supabase, userId, date);
}
