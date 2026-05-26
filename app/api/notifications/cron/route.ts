import { NextResponse } from "next/server";
import { runScheduler } from "@/lib/notifications/scheduler";
import { createApiErrorResponse } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // local dev — allow

  const authHeader = request.headers.get("authorization") ?? "";
  const queryToken = new URL(request.url).searchParams.get("token");

  return (
    authHeader === `Bearer ${secret}` ||
    queryToken === secret ||
    request.headers.get("x-cron-secret") === secret
  );
}

async function handle(request: Request) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dateParam = new URL(request.url).searchParams.get("now");
    const now = dateParam ? new Date(dateParam) : new Date();

    const result = await runScheduler(now);

    return NextResponse.json({
      ranAt: now.toISOString(),
      processed: result.processed,
      skipped: result.skipped,
      sent: result.sent.map((message) => ({
        userId: message.userId,
        kind: message.template.kind,
        channels: message.channels,
        title: message.template.title,
      })),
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
