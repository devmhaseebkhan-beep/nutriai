import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { insertExerciseLog, listExerciseLogs } from "@/lib/db/repositories";
import { createApiErrorResponse, AppError } from "@/lib/errors";
import {
  calculateExerciseCalories,
  type ExerciseActivityId,
  type ExerciseIntensity,
} from "@/lib/exercise/calories";
import { awardEvent } from "@/lib/gamification/engine";
import { mapExerciseLogRow } from "@/types/database";

const activityIds = [
  "walking",
  "running",
  "cycling",
  "gym",
  "swimming",
  "cricket",
  "home_workout",
] as const;

const exerciseLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  activity: z.enum(activityIds),
  intensity: z.enum(["light", "moderate", "intense"]).default("moderate"),
  duration: z.number().int().positive().max(600),
  steps: z.number().int().min(0).max(100_000).optional(),
  caloriesBurned: z.number().min(0).optional(),
  weightKg: z.number().positive().max(300).optional(),
});

export async function GET(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") ?? undefined;

    if (useFakeDb()) {
      const logs = listExerciseLogs(user.id, date);
      return NextResponse.json({ data: logs.map(mapExerciseLogRow) });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    let query = supabase
      .from("exercise_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (date) {
      query = query.eq("date", date);
    }

    const { data, error } = await query;

    if (error) {
      throw new AppError(error.message, 500, "EXERCISE_LOG_FETCH_FAILED");
    }

    return NextResponse.json({ data: (data ?? []).map(mapExerciseLogRow) });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const parsed = exerciseLogSchema.parse(body);

    let weightKg = parsed.weightKg;

    if (!weightKg) {
      if (useFakeDb()) {
        const { getProfileByUserId } = await import("@/lib/db/repositories");
        const profile = getProfileByUserId(user.id);
        weightKg = profile?.weight;
      } else {
        const { createClient } = await import("@/lib/supabase/server");
        const supabase = await createClient();
        const { data: profile } = await supabase
          .from("profiles")
          .select("weight")
          .eq("user_id", user.id)
          .maybeSingle();
        weightKg = profile?.weight;
      }
    }

    if (!weightKg) {
      throw new AppError("User weight is required for calorie calculation", 400, "WEIGHT_REQUIRED");
    }

    const caloriesBurned =
      parsed.caloriesBurned ??
      calculateExerciseCalories({
        activity: parsed.activity as ExerciseActivityId,
        intensity: parsed.intensity as ExerciseIntensity,
        durationMinutes: parsed.duration,
        weightKg,
        steps: parsed.steps,
      });

    const activityLabel = parsed.activity.replace(/_/g, " ");

    if (useFakeDb()) {
      const log = insertExerciseLog(user.id, {
        date: parsed.date,
        activity: activityLabel,
        duration: parsed.duration,
        caloriesBurned,
      });

      const reward = await awardEvent({
        userId: user.id,
        kind: "exercise_log",
        date: parsed.date,
      });

      return NextResponse.json(
        { data: mapExerciseLogRow(log), reward },
        { status: 201 }
      );
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("exercise_logs")
      .insert({
        user_id: user.id,
        date: parsed.date,
        activity: activityLabel,
        duration: parsed.duration,
        calories_burned: caloriesBurned,
      })
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 500, "EXERCISE_LOG_INSERT_FAILED");
    }

    const reward = await awardEvent({
      userId: user.id,
      kind: "exercise_log",
      date: parsed.date,
    });

    return NextResponse.json(
      { data: mapExerciseLogRow(data), reward },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 400 }
      );
    }

    return createApiErrorResponse(error);
  }
}
