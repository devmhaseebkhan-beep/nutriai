import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import {
  getNotificationPreferencesAsync,
  updateNotificationPreferencesAsync,
} from "@/lib/db/repositories-async";
import { createApiErrorResponse } from "@/lib/errors";
import { DEFAULT_NOTIFICATION_PREFERENCES } from "@/lib/notifications/preferences";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const preferencesSchema = z.object({
  enabled: z.boolean(),
  silentMode: z.boolean(),
  breakfastTime: z.string().regex(timeRegex),
  lunchTime: z.string().regex(timeRegex),
  dinnerTime: z.string().regex(timeRegex),
  waterIntervalHours: z.number().int().min(0).max(12),
  weeklyReport: z.boolean(),
  channels: z.object({
    inApp: z.boolean(),
    whatsapp: z.boolean(),
  }),
});

export async function GET() {
  try {
    const { user } = await requireAuthUser();
    const prefs = await getNotificationPreferencesAsync(user.id);
    return NextResponse.json({ data: prefs });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const parsed = preferencesSchema.parse(body);

    const updated = await updateNotificationPreferencesAsync(user.id, parsed);
    return NextResponse.json({ data: updated });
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

export async function POST() {
  return NextResponse.json({ data: DEFAULT_NOTIFICATION_PREFERENCES });
}
