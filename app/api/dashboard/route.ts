import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import {
  getFakeDashboardSummary,
  getSupabaseDashboardSummary,
} from "@/lib/dashboard-data";
import { getTodayDateString } from "@/lib/date";
import { createApiErrorResponse } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") ?? getTodayDateString();

    const result = useFakeDb()
      ? getFakeDashboardSummary(user.id, date)
      : await getSupabaseDashboardSummary(user.id, date);

    if (!result) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({ data: result });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}
