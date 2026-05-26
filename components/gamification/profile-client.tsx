"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Flame,
  Lock,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { GamificationState, PointsEntry } from "@/types";
import { AppLogo } from "@/components/shared/app-logo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LeaderboardEntry {
  rank: number;
  userId: string;
  isCurrentUser: boolean;
  displayName: string;
  points: number;
}

const EVENT_LABELS: Record<PointsEntry["kind"], string> = {
  food_log: "Food log",
  exercise_log: "Exercise log",
  weight_log: "Weight log",
  water_log: "Water log",
  calorie_target_hit: "Calorie target hit",
  streak_bonus: "Streak / badge bonus",
};

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

interface ProfileClientProps {
  userName?: string;
}

export function ProfileClient({ userName }: ProfileClientProps) {
  const [state, setState] = useState<GamificationState | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [stateRes, lbRes] = await Promise.all([
        fetch("/api/gamification"),
        fetch("/api/leaderboard"),
      ]);

      const stateResult = await stateRes.json();
      const lbResult = await lbRes.json();

      if (!stateRes.ok) {
        throw new Error(stateResult.error ?? "Failed to load profile");
      }

      setState(stateResult.data);
      setLeaderboard(lbResult.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const earnedCount = state?.badges.filter((b) => b.earned).length ?? 0;
  const totalBadges = state?.badges.length ?? 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 to-background">
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <AppLogo href="/dashboard" />
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "border-emerald-200"
            )}
          >
            <ArrowLeft className="size-4" />
            Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 pb-24">
        <div>
          <h1 className="text-2xl font-bold text-emerald-900">
            {userName ? `${userName}'s Profile` : "Your Profile"}
          </h1>
          <p className="text-sm text-muted-foreground">Streaks, badges & points</p>
        </div>

        {loading || !state ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <>
            {/* Headline cards */}
            <div className="grid grid-cols-3 gap-3">
              <Card className="border-emerald-100 shadow-sm">
                <CardContent className="flex flex-col items-center gap-1 p-4 text-center">
                  <Flame className="size-6 text-orange-500" />
                  <p className="text-2xl font-bold text-emerald-900">
                    {state.streak.currentStreak}
                  </p>
                  <p className="text-[10px] uppercase text-muted-foreground">
                    Current streak
                  </p>
                </CardContent>
              </Card>
              <Card className="border-emerald-100 shadow-sm">
                <CardContent className="flex flex-col items-center gap-1 p-4 text-center">
                  <Trophy className="size-6 text-amber-500" />
                  <p className="text-2xl font-bold text-emerald-900">
                    {state.totalPoints}
                  </p>
                  <p className="text-[10px] uppercase text-muted-foreground">
                    Total points
                  </p>
                </CardContent>
              </Card>
              <Card className="border-emerald-100 shadow-sm">
                <CardContent className="flex flex-col items-center gap-1 p-4 text-center">
                  <Award className="size-6 text-emerald-600" />
                  <p className="text-2xl font-bold text-emerald-900">
                    {earnedCount}/{totalBadges}
                  </p>
                  <p className="text-[10px] uppercase text-muted-foreground">
                    Badges earned
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Badges */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  Badges (تمغے)
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Locked badges show conditions to unlock
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {state.badges.map(({ badge, earned, awardedAt }) => (
                    <div
                      key={badge.id}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition-colors",
                        earned
                          ? "border-emerald-300 bg-emerald-50"
                          : "border-gray-200 bg-gray-50 opacity-60"
                      )}
                    >
                      <span className="text-3xl">
                        {earned ? badge.emoji : <Lock className="inline size-5" />}
                      </span>
                      <p className="text-xs font-semibold text-emerald-900">
                        {badge.nameEn}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {badge.descriptionEn}
                      </p>
                      {earned && awardedAt && (
                        <p className="text-[10px] text-emerald-600">
                          {formatRelative(awardedAt)}
                        </p>
                      )}
                      {!earned && (
                        <p className="text-[10px] text-amber-600">
                          +{badge.points} pts
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Leaderboard */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base text-emerald-900 flex items-center gap-2">
                    <Users className="size-4" />
                    Weekly Leaderboard
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Anonymous by default
                  </p>
                </div>
                <p className="text-xs font-semibold text-emerald-700">
                  You: {state.weeklyPoints} pts
                </p>
              </CardHeader>
              <CardContent>
                {leaderboard.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No activity this week yet. Log something to climb!
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {leaderboard.map((entry) => (
                      <li
                        key={entry.userId}
                        className={cn(
                          "flex items-center justify-between rounded-lg px-3 py-2 text-sm",
                          entry.isCurrentUser
                            ? "bg-emerald-100 font-semibold text-emerald-900"
                            : "bg-emerald-50/50 text-emerald-800"
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <span className="w-6 text-center text-xs text-muted-foreground">
                            #{entry.rank}
                          </span>
                          {entry.displayName}
                          {entry.isCurrentUser && (
                            <span className="text-[10px] uppercase text-emerald-600">
                              you
                            </span>
                          )}
                        </span>
                        <span className="text-sm font-bold">{entry.points}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Recent events */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900 flex items-center gap-2">
                  <Sparkles className="size-4" />
                  Recent Points
                </CardTitle>
              </CardHeader>
              <CardContent>
                {state.recentEvents.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    Log food, exercise or weight to start earning points!
                  </p>
                ) : (
                  <ul className="divide-y divide-emerald-50">
                    {state.recentEvents.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between py-2 text-sm"
                      >
                        <div>
                          <p className="text-emerald-900">{EVENT_LABELS[entry.kind]}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatRelative(entry.awardedAt)}
                          </p>
                        </div>
                        <span className="font-semibold text-emerald-700">
                          +{entry.points}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
