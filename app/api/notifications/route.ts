import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import {
  getNotificationsForUser,
  markNotificationsRead,
} from "@/lib/db/repositories";
import { AppError, createApiErrorResponse } from "@/lib/errors";
import type { NotificationEntry } from "@/types";

function toEntry(row: {
  id: string;
  user_id: string;
  kind: NotificationEntry["kind"];
  channel: NotificationEntry["channel"];
  title: string;
  body: string;
  sent_at: string;
  read: boolean;
}): NotificationEntry {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    channel: row.channel,
    title: row.title,
    body: row.body,
    sentAt: row.sent_at,
    read: row.read,
  };
}

export async function GET(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const url = new URL(request.url);
    const limit = Math.min(50, Number(url.searchParams.get("limit") ?? "20"));

    if (useFakeDb()) {
      const items = getNotificationsForUser(user.id, limit).map(toEntry);
      const unread = items.filter((entry) => !entry.read).length;
      return NextResponse.json({ data: { items, unread } });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("sent_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw new AppError(error.message, 500, "NOTIFICATIONS_FETCH_FAILED");
    }

    const items = (data ?? []).map(toEntry);
    const unread = items.filter((entry) => !entry.read).length;
    return NextResponse.json({ data: { items, unread } });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

const markReadSchema = z.object({
  ids: z.array(z.string()).optional(),
});

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json().catch(() => ({}));
    const { ids } = markReadSchema.parse(body);

    if (useFakeDb()) {
      const count = markNotificationsRead(user.id, ids);
      return NextResponse.json({ data: { marked: count } });
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const supabaseAny = supabase as unknown as {
      from: (table: string) => {
        update: (values: Record<string, unknown>) => {
          eq: (
            column: string,
            value: unknown
          ) => {
            eq: (
              column: string,
              value: unknown
            ) => {
              in: (column: string, values: string[]) => unknown;
              select: (
                cols: string
              ) => Promise<{ error: { message: string } | null; count: number | null }>;
            };
          };
        };
      };
    };

    let query = supabaseAny
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);

    if (ids && ids.length > 0) {
      query = query.in("id", ids) as typeof query;
    }

    const { error, count } = await (
      query as unknown as {
        select: (
          cols: string
        ) => Promise<{ error: { message: string } | null; count: number | null }>;
      }
    ).select("id");

    if (error) {
      throw new AppError(error.message, 500, "NOTIFICATIONS_UPDATE_FAILED");
    }

    return NextResponse.json({ data: { marked: count ?? 0 } });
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
