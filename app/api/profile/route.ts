import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { getProfileByUserId, upsertProfile } from "@/lib/db/repositories";
import { createApiErrorResponse, AppError } from "@/lib/errors";
import { mapProfileRow } from "@/types/database";
import type { ActivityLevel, Gender, Goal } from "@/types";

const profileSchema = z.object({
  age: z.number().int().min(13).max(120),
  gender: z.enum(["male", "female", "other"]),
  height: z.number().positive().max(250),
  weight: z.number().positive().max(300),
  activityLevel: z.enum([
    "sedentary",
    "light",
    "moderate",
    "active",
    "very_active",
    "extra_active",
  ]),
  goal: z.enum(["lose_weight", "maintain", "gain_weight", "build_muscle"]),
  onboardingCompleted: z.boolean().optional(),
});

export async function GET() {
  try {
    const { user } = await requireAuthUser();

    if (useFakeDb()) {
      const profile = getProfileByUserId(user.id);
      return NextResponse.json({ data: profile ? mapProfileRow(profile) : null });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 500, "PROFILE_FETCH_FAILED");
    }

    return NextResponse.json({ data: data ? mapProfileRow(data) : null });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const parsed = profileSchema.parse(body);

    if (useFakeDb()) {
      const profile = upsertProfile(user.id, {
        age: parsed.age,
        gender: parsed.gender as Gender,
        height: parsed.height,
        weight: parsed.weight,
        activityLevel: parsed.activityLevel as ActivityLevel,
        goal: parsed.goal as Goal,
        onboardingCompleted: parsed.onboardingCompleted ?? true,
      });

      return NextResponse.json({ data: mapProfileRow(profile) });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          user_id: user.id,
          age: parsed.age,
          gender: parsed.gender as Gender,
          height: parsed.height,
          weight: parsed.weight,
          activity_level: parsed.activityLevel as ActivityLevel,
          goal: parsed.goal as Goal,
          onboarding_completed: parsed.onboardingCompleted ?? true,
        },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 500, "PROFILE_UPSERT_FAILED");
    }

    return NextResponse.json({ data: mapProfileRow(data) });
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
