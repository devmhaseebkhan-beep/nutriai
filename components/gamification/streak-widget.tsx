"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, Trophy } from "lucide-react";
import type { GamificationState } from "@/types";
import { Card, CardContent } from "@/components/ui/card";

interface StreakWidgetProps {
  refreshKey?: number;
}

export function StreakWidget({ refreshKey }: StreakWidgetProps) {
  const [state, setState] = useState<GamificationState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/gamification");
        if (!response.ok) return;
        const result = await response.json();
        if (!cancelled) setState(result.data);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (loading || !state) return null;

  const { currentStreak, longestStreak } = state.streak;

  return (
    <Card className="border-emerald-100 shadow-sm">
      <CardContent className="flex items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-full bg-orange-100 text-2xl">
            <Flame className="size-6 text-orange-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-900">
              {currentStreak} <span className="text-base font-normal">day{currentStreak === 1 ? "" : "s"}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Current streak (longest: {longestStreak})
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <p className="flex items-center gap-1 text-sm font-semibold text-emerald-700">
            <Trophy className="size-4 text-amber-500" />
            {state.weeklyPoints} pts
          </p>
          <Link
            href="/dashboard/profile"
            className="text-xs text-emerald-600 hover:underline"
          >
            View profile
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
