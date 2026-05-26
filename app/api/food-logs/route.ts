import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { listFoodLogs, upsertFoodLog, appendFoodItems } from "@/lib/db/repositories";
import { createApiErrorResponse, AppError } from "@/lib/errors";
import { sumFoodLogMacros } from "@/lib/calculations";
import { awardEvent } from "@/lib/gamification/engine";
import { mapFoodLogRow } from "@/types/database";

const foodItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.number().positive(),
  unit: z.string().min(1),
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
  meal: z.enum(["breakfast", "lunch", "dinner", "snacks"]).optional(),
});

const foodLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  items: z.array(foodItemSchema).min(1),
  append: z.boolean().optional(),
});

export async function GET(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") ?? undefined;

    if (useFakeDb()) {
      const logs = listFoodLogs(user.id, date);
      return NextResponse.json({ data: logs.map(mapFoodLogRow) });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    let query = supabase
      .from("food_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false });

    if (date) {
      query = query.eq("date", date);
    }

    const { data, error } = await query;

    if (error) {
      throw new AppError(error.message, 500, "FOOD_LOG_FETCH_FAILED");
    }

    return NextResponse.json({ data: (data ?? []).map(mapFoodLogRow) });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const parsed = foodLogSchema.parse(body);

    const totalCalories = parsed.items.reduce(
      (sum, item) => sum + item.calories,
      0
    );
    const macros = sumFoodLogMacros(parsed.items);

    if (useFakeDb()) {
      const log = parsed.append
        ? appendFoodItems(user.id, parsed.date, parsed.items)
        : upsertFoodLog(
            user.id,
            parsed.date,
            parsed.items,
            totalCalories,
            macros
          );

      const reward = await awardEvent({
        userId: user.id,
        kind: "food_log",
        date: parsed.date,
      });

      return NextResponse.json(
        { data: mapFoodLogRow(log), reward },
        { status: 201 }
      );
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();

    let itemsToSave = parsed.items;

    if (parsed.append) {
      const { data: existing } = await supabase
        .from("food_logs")
        .select("items")
        .eq("user_id", user.id)
        .eq("date", parsed.date)
        .maybeSingle();

      itemsToSave = [...((existing?.items as typeof parsed.items) ?? []), ...parsed.items];
    }

    const mergedCalories = itemsToSave.reduce((sum, item) => sum + item.calories, 0);
    const mergedMacros = sumFoodLogMacros(itemsToSave);

    const { data, error } = await supabase
      .from("food_logs")
      .upsert(
        {
          user_id: user.id,
          date: parsed.date,
          items: itemsToSave,
          total_calories: mergedCalories,
          macros: mergedMacros,
        },
        { onConflict: "user_id,date" }
      )
      .select("*")
      .single();

    if (error) {
      throw new AppError(error.message, 500, "FOOD_LOG_UPSERT_FAILED");
    }

    const reward = await awardEvent({
      userId: user.id,
      kind: "food_log",
      date: parsed.date,
    });

    return NextResponse.json(
      { data: mapFoodLogRow(data), reward },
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
