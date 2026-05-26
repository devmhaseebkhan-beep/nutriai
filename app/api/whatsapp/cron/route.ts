import { NextResponse } from "next/server";
import {
  getFakeDashboardSummary,
  getDashboardSummaryAdmin,
} from "@/lib/dashboard-data";
import { getTodayDateString } from "@/lib/date";
import { useFakeDb } from "@/lib/db/config";
import {
  getProfileByUserIdAsync,
  listWhatsappUsersForRemindersAsync,
} from "@/lib/db/repositories-async";
import { sendWhatsAppText } from "@/lib/whatsapp/client";
import {
  formatEveningReminder,
  formatMorningReminder,
} from "@/lib/whatsapp/messages";
import { calculateNutritionTargets } from "@/lib/calculations";
import { createApiErrorResponse } from "@/lib/errors";
import { mapProfileRow } from "@/types/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ReminderKind = "morning" | "evening";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;

  const authHeader = request.headers.get("authorization") ?? "";
  const queryToken = new URL(request.url).searchParams.get("token");

  return (
    authHeader === `Bearer ${secret}` ||
    queryToken === secret ||
    request.headers.get("x-cron-secret") === secret
  );
}

function resolveKind(request: Request): ReminderKind {
  const param = new URL(request.url).searchParams.get("kind");
  if (param === "evening") return "evening";
  if (param === "morning") return "morning";

  const hour = new Date().getHours();
  return hour < 14 ? "morning" : "evening";
}

async function loadSummary(userId: string) {
  if (useFakeDb()) return getFakeDashboardSummary(userId, getTodayDateString());
  return getDashboardSummaryAdmin(userId, getTodayDateString());
}

async function buildReminder(
  userId: string,
  kind: ReminderKind
): Promise<string | null> {
  const result = await loadSummary(userId);

  if (!result) {
    const row = await getProfileByUserIdAsync(userId);
    if (!row) return null;
    const profile = mapProfileRow(row);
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
    return kind === "morning" ? formatMorningReminder(profile, target) : null;
  }

  if (kind === "morning") {
    return formatMorningReminder(result.profile, result.summary.caloriesTarget);
  }

  return formatEveningReminder(result.profile, result.summary);
}

async function handle(request: Request) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const kind = resolveKind(request);
    const users = await listWhatsappUsersForRemindersAsync();

    const results = await Promise.all(
      users.map(async (user) => {
        if (!user.user_id)
          return { phone: user.phone, sent: false, reason: "no-user" };

        const message = await buildReminder(user.user_id, kind);
        if (!message) {
          return { phone: user.phone, sent: false, reason: "no-message" };
        }

        const sendResult = await sendWhatsAppText(user.phone, message);
        return {
          phone: user.phone,
          sent: sendResult.ok,
          error: sendResult.error,
        };
      })
    );

    return NextResponse.json({
      kind,
      processed: results.length,
      results,
    });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  return handle(request);
}

export async function GET(request: Request) {
  return handle(request);
}
