import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { upsertProfile } from "@/lib/db/repositories";
import { calculateNutritionTargets } from "@/lib/calculations";
import { createApiErrorResponse, AppError } from "@/lib/errors";
import { mapProfileRow } from "@/types/database";
import type { ActivityLevel, Gender, Goal } from "@/types";

const onboardingSchema = z.object({
  name: z.string().min(2).max(100),
  age: z.number().int().min(13).max(120),
  gender: z.enum(["male", "female"]),
  height: z.number().positive().max(250),
  weight: z.number().positive().max(300),
  activityLevel: z.enum([
    "sedentary",
    "light",
    "moderate",
    "active",
    "extra_active",
  ]),
  goal: z.enum(["lose_weight", "maintain", "gain_weight"]),
  targetWeight: z.number().positive().max(300),
  timelineWeeks: z.number().int().min(1).max(104),
});

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const parsed = onboardingSchema.parse(body);

    const targets = calculateNutritionTargets({
      age: parsed.age,
      gender: parsed.gender as Gender,
      height: parsed.height,
      weight: parsed.weight,
      activityLevel: parsed.activityLevel as ActivityLevel,
      goal: parsed.goal as Goal,
    });

    const profilePayload = {
      name: parsed.name,
      age: parsed.age,
      gender: parsed.gender as Gender,
      height: parsed.height,
      weight: parsed.weight,
      activityLevel: parsed.activityLevel as ActivityLevel,
      goal: parsed.goal as Goal,
      targetWeight: parsed.targetWeight,
      timelineWeeks: parsed.timelineWeeks,
      bmr: targets.bmr,
      tdee: targets.tdee,
      targetCalories: targets.targetCalories,
      macros: targets.macros,
      onboardingCompleted: true,
    };

    if (useFakeDb()) {
      const profile = upsertProfile(user.id, profilePayload);
      return NextResponse.json({
        data: {
          profile: mapProfileRow(profile),
          targets,
        },
      });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          user_id: user.id,
          name: parsed.name,
          age: parsed.age,
          gender: parsed.gender,
          height: parsed.height,
          weight: parsed.weight,
          activity_level: parsed.activityLevel,
          goal: parsed.goal,
          target_weight: parsed.targetWeight,
          timeline_weeks: parsed.timelineWeeks,
          bmr: targets.bmr,
          tdee: targets.tdee,
          target_calories: targets.targetCalories,
          macros: targets.macros,
          onboarding_completed: true,
        },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 500, "ONBOARDING_SAVE_FAILED");
    }

    return NextResponse.json({
      data: {
        profile: mapProfileRow(data),
        targets,
      },
    });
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
