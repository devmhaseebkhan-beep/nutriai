import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { insertFamilyMember, listFamilyMembers } from "@/lib/db/repositories";
import { createApiErrorResponse, AppError } from "@/lib/errors";
import { mapFamilyMemberRow } from "@/types/database";
import type { ActivityLevel, Gender, Goal } from "@/types";

const familyMemberSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().min(1).max(120),
  gender: z.enum(["male", "female", "other"]),
  height: z.number().positive().max(250),
  weight: z.number().positive().max(300),
  activityLevel: z.enum([
    "sedentary",
    "light",
    "moderate",
    "active",
    "very_active",
  ]),
  goal: z.enum(["lose_weight", "maintain", "gain_weight", "build_muscle"]),
  relationship: z.string().optional(),
});

export async function GET() {
  try {
    const { user } = await requireAuthUser();

    if (useFakeDb()) {
      const members = listFamilyMembers(user.id);
      return NextResponse.json({ data: members.map(mapFamilyMemberRow) });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("family_members")
      .select("*")
      .eq("caregiver_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new AppError(error.message, 500, "FAMILY_MEMBER_FETCH_FAILED");
    }

    return NextResponse.json({ data: (data ?? []).map(mapFamilyMemberRow) });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const parsed = familyMemberSchema.parse(body);

    if (useFakeDb()) {
      const member = insertFamilyMember(user.id, {
        name: parsed.name,
        age: parsed.age,
        gender: parsed.gender as Gender,
        height: parsed.height,
        weight: parsed.weight,
        activityLevel: parsed.activityLevel as ActivityLevel,
        goal: parsed.goal as Goal,
        relationship: parsed.relationship,
      });

      return NextResponse.json(
        { data: mapFamilyMemberRow(member) },
        { status: 201 }
      );
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("family_members")
      .insert({
        caregiver_id: user.id,
        name: parsed.name,
        age: parsed.age,
        gender: parsed.gender as Gender,
        height: parsed.height,
        weight: parsed.weight,
        activity_level: parsed.activityLevel as ActivityLevel,
        goal: parsed.goal as Goal,
        relationship: parsed.relationship ?? null,
      })
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 500, "FAMILY_MEMBER_INSERT_FAILED");
    }

    return NextResponse.json(
      { data: mapFamilyMemberRow(data) },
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
