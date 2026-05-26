import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import {
  getStreakAsync,
  listBadgesAsync,
  listPointsForUserAsync,
  sumPointsForUserAsync,
} from "@/lib/db/repositories-async";
import { BADGE_CATALOG, BADGE_ORDER } from "@/lib/gamification/badges";
import { toPointsEntry } from "@/lib/gamification/engine";
import { createApiErrorResponse } from "@/lib/errors";
import type { GamificationState, UserStreak } from "@/types";

function emptyStreak(userId: string): UserStreak {
  return {
    userId,
    currentStreak: 0,
    longestStreak: 0,
    lastLogDate: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function GET() {
  try {
    const { user } = await requireAuthUser();

    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [streakRow, totalPoints, weeklyPoints, earnedRows, recentRows] =
      await Promise.all([
        getStreakAsync(user.id),
        sumPointsForUserAsync(user.id),
        sumPointsForUserAsync(user.id, since),
        listBadgesAsync(user.id),
        listPointsForUserAsync(user.id),
      ]);

    const streak: UserStreak = streakRow
      ? {
          userId: streakRow.user_id,
          currentStreak: streakRow.current_streak,
          longestStreak: streakRow.longest_streak,
          lastLogDate: streakRow.last_log_date,
          updatedAt: streakRow.updated_at,
        }
      : emptyStreak(user.id);

    const earned = new Map(earnedRows.map((entry) => [entry.badge_id, entry]));

    const badges = BADGE_ORDER.map((badgeId) => {
      const def = BADGE_CATALOG[badgeId];
      const earnedEntry = earned.get(badgeId);
      return {
        badge: def,
        earned: Boolean(earnedEntry),
        awardedAt: earnedEntry?.awarded_at,
      };
    });

    const recentEvents = recentRows.slice(0, 20).map(toPointsEntry);

    const state: GamificationState = {
      streak,
      totalPoints,
      weeklyPoints,
      badges,
      recentEvents,
    };

    return NextResponse.json({ data: state });
  } catch (error) {
    return createApiErrorResponse(error);
  }
}
