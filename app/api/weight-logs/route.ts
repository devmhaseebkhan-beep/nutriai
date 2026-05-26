import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { listWeightLogs, upsertWeightLog } from "@/lib/db/repositories";
import { createApiErrorResponse, AppError } from "@/lib/errors";
import { awardEvent } from "@/lib/gamification/engine";
import { mapWeightLogRow } from "@/types/database";

const weightLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weight: z.number().positive().max(300),
});

export async function GET(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") ?? undefined;

    if (useFakeDb()) {
      const logs = listWeightLogs(user.id, date);
      return NextResponse.json({ data: logs.map(mapWeightLogRow) });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    let query = supabase
      .from("weight_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false });

    if (date) {
      query = query.eq("date", date);
    }

    const { data, error } = await query;

    if (error) {
      throw new AppError(error.message, 500, "WEIGHT_LOG_FETCH_FAILED");
    }

    return NextResponse.json({ data: (data ?? []).map(mapWeightLogRow) });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const parsed = weightLogSchema.parse(body);

    if (useFakeDb()) {
      const log = upsertWeightLog(user.id, parsed.date, parsed.weight);
      const reward = await awardEvent({
        userId: user.id,
        kind: "weight_log",
        date: parsed.date,
      });
      return NextResponse.json(
        { data: mapWeightLogRow(log), reward },
        { status: 201 }
      );
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("weight_logs")
      .upsert(
        {
          user_id: user.id,
          date: parsed.date,
          weight: parsed.weight,
        },
        { onConflict: "user_id,date" }
      )
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 500, "WEIGHT_LOG_UPSERT_FAILED");
    }

    await supabase
      .from("profiles")
      .update({ weight: parsed.weight })
      .eq("user_id", user.id);

    const reward = await awardEvent({
      userId: user.id,
      kind: "weight_log",
      date: parsed.date,
    });

    return NextResponse.json(
      { data: mapWeightLogRow(data), reward },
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
