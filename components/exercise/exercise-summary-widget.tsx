"use client";

import Link from "next/link";
import { Activity, ArrowLeft, Clock, Flame } from "lucide-react";
import type { ExerciseLog } from "@/types";
import { formatActivityDisplay } from "@/lib/exercise/activities";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ExerciseSummaryWidgetProps {
  logs: ExerciseLog[];
  totalCaloriesBurned: number;
  totalDurationMinutes: number;
}

export function ExerciseSummaryWidget({
  logs,
  totalCaloriesBurned,
  totalDurationMinutes,
}: ExerciseSummaryWidgetProps) {
  return (
    <Card className="border-emerald-100 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base text-emerald-900">
            Today&apos;s Exercise (آج کی ورزش)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {totalDurationMinutes} min · {totalCaloriesBurned} kcal burned
          </p>
        </div>
        <Link
          href="/dashboard/exercise"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "border-emerald-200 text-emerald-700"
          )}
        >
          Log
        </Link>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <Activity className="size-8 text-emerald-300" />
            <p className="text-sm text-muted-foreground">No exercise logged today</p>
            <Link
              href="/dashboard/exercise"
              className={cn(buttonVariants({ size: "sm" }), "bg-emerald-600 hover:bg-emerald-700")}
            >
              Log Exercise
            </Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {logs.slice(0, 4).map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between rounded-lg bg-emerald-50/60 px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium text-emerald-900">
                    {formatActivityDisplay(log.activity)}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3" />
                    {log.duration} min
                  </p>
                </div>
                <span className="flex items-center gap-1 font-semibold text-emerald-700">
                  <Flame className="size-3.5" />
                  {log.caloriesBurned} kcal
                </span>
              </li>
            ))}
            {logs.length > 4 && (
              <li className="text-center text-xs text-muted-foreground">
                +{logs.length - 4} more ·{" "}
                <Link href="/dashboard/exercise" className="text-emerald-600 underline">
                  View all
                </Link>
              </li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
