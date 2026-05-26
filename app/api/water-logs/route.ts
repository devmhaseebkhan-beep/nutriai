import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { incrementWaterGlass } from "@/lib/db/repositories";
import { getTodayDateString } from "@/lib/date";
import { createApiErrorResponse, AppError } from "@/lib/errors";
import { awardEvent } from "@/lib/gamification/engine";

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json().catch(() => ({}));
    const parsed = z
      .object({ date: z.string().optional() })
      .parse(body);
    const date = parsed.date ?? getTodayDateString();

    if (useFakeDb()) {
      const log = incrementWaterGlass(user.id, date);
      const reward =
        log.glasses === 1
          ? await awardEvent({ userId: user.id, kind: "water_log", date })
          : null;
      return NextResponse.json({
        data: { glasses: log.glasses, date: log.date },
        reward,
      });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from("water_logs")
      .select("*")
      .eq("user_id", user.id)
      .eq("date", date)
      .maybeSingle();

    const glasses = (existing?.glasses ?? 0) + 1;

    const { data, error } = await supabase
      .from("water_logs")
      .upsert(
        { user_id: user.id, date, glasses },
        { onConflict: "user_id,date" }
      )
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 500, "WATER_LOG_UPSERT_FAILED");
    }

    const reward =
      glasses === 1
        ? await awardEvent({ userId: user.id, kind: "water_log", date })
        : null;

    return NextResponse.json({
      data: { glasses: data.glasses, date: data.date },
      reward,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Validation failed" }, { status: 400 });
    }
    return createApiErrorResponse(error);
  }
}
