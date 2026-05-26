import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import { leaderboardWeeklyAsync } from "@/lib/db/repositories-async";
import { createApiErrorResponse } from "@/lib/errors";

function anonymize(name: string, index: number): string {
  if (!name || name === "Anonymous") return `User #${index + 1}`;
  return name.split(/\s+/)[0];
}

export async function GET(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const url = new URL(request.url);
    const showNames = url.searchParams.get("names") === "true";
    const limit = Math.min(50, Number(url.searchParams.get("limit") ?? "10"));

    const ranked = await leaderboardWeeklyAsync(limit);

    const data = ranked.map((entry, index) => ({
      rank: index + 1,
      userId: entry.userId,
      isCurrentUser: entry.userId === user.id,
      displayName: showNames ? entry.name : anonymize(entry.name, index),
      points: entry.points,
    }));

    return NextResponse.json({ data });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}
