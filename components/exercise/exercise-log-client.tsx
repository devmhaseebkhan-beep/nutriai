"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Flame } from "lucide-react";
import { toast } from "sonner";
import type { ExerciseLog, UserProfile } from "@/types";
import { AppLogo } from "@/components/shared/app-logo";
import { ExerciseLogForm } from "@/components/exercise/exercise-log-form";
import { formatActivityDisplay } from "@/lib/exercise/activities";
import { getTodayDateString } from "@/lib/date";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ExerciseLogClient() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const date = getTodayDateString();

  const loadData = useCallback(async () => {
    try {
      const [dashboardRes, exerciseRes] = await Promise.all([
        fetch("/api/dashboard"),
        fetch(`/api/exercise-logs?date=${date}`),
      ]);

      const dashboardResult = await dashboardRes.json();
      const exerciseResult = await exerciseRes.json();

      if (!dashboardRes.ok) {
        throw new Error(dashboardResult.error ?? "Failed to load profile");
      }

      if (!exerciseRes.ok) {
        throw new Error(exerciseResult.error ?? "Failed to load exercise logs");
      }

      setProfile(dashboardResult.data.profile);
      setLogs(exerciseResult.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalCalories = logs.reduce((sum, log) => sum + log.caloriesBurned, 0);
  const totalDuration = logs.reduce((sum, log) => sum + log.duration, 0);

  async function handleSaved() {
    toast.success("Exercise logged! (ورزش محفوظ ہو گئی)");
    await loadData();
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 to-background">
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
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

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 pb-24">
        <div>
          <h1 className="text-2xl font-bold text-emerald-900">Log Exercise</h1>
          <p className="text-sm text-muted-foreground">ورزش درج کریں</p>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : profile ? (
          <>
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  New Activity (نئی سرگرمی)
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Weight: {profile.weight} kg · MET formula applied
                </p>
              </CardHeader>
              <CardContent>
                <ExerciseLogForm
                  weightKg={profile.weight}
                  date={date}
                  onSaved={handleSaved}
                />
              </CardContent>
            </Card>

            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  Today&apos;s Log (آج کا ریکارڈ)
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  {totalDuration} min · {totalCalories} kcal total
                </p>
              </CardHeader>
              <CardContent>
                {logs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No exercises logged yet today.</p>
                ) : (
                  <ul className="space-y-2">
                    {logs.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/40 px-4 py-3"
                      >
                        <div>
                          <p className="font-medium text-emerald-900">
                            {formatActivityDisplay(log.activity)}
                          </p>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="size-3" />
                            {log.duration} minutes
                          </p>
                        </div>
                        <span className="flex items-center gap-1 font-semibold text-emerald-700">
                          <Flame className="size-4" />
                          {log.caloriesBurned} kcal
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <p className="text-sm text-red-600">Profile not found. Complete onboarding first.</p>
        )}
      </main>
    </div>
  );
}
