"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Droplets,
  MessageSquarePlus,
  Plus,
  Scale,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  DashboardSummary,
  MealType,
  UserProfile,
} from "@/types";
import { AppLogo } from "@/components/shared/app-logo";
import { FoodChatModal } from "@/components/food/FoodChatModal";
import { QuickAdd } from "@/components/food/QuickAdd";
import { ExerciseSummaryWidget } from "@/components/exercise/exercise-summary-widget";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { StreakWidget } from "@/components/gamification/streak-widget";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { MacroBars } from "@/components/dashboard/macro-bars";
import { ProgressRing } from "@/components/dashboard/progress-ring";
import { WeightTrendChart } from "@/components/dashboard/weight-trend-chart";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const MEALS: Array<{ key: MealType; labelEn: string; labelUr: string }> = [
  { key: "breakfast", labelEn: "Breakfast", labelUr: "ناشتہ" },
  { key: "lunch", labelEn: "Lunch", labelUr: "دوپہر کا کھانا" },
  { key: "dinner", labelEn: "Dinner", labelUr: "رات کا کھانا" },
  { key: "snacks", labelEn: "Snacks", labelUr: "سنیکس" },
];

type ModalType = "weight" | null;

interface DashboardClientProps {
  userName?: string;
}

export function DashboardClient({ userName }: DashboardClientProps) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [modal, setModal] = useState<ModalType>(null);
  const [foodChatOpen, setFoodChatOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState<MealType>("breakfast");
  const [weightValue, setWeightValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Failed to load dashboard");
      setProfile(result.data.profile);
      setSummary(result.data.summary);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function openFoodChat(meal: MealType = "breakfast") {
    setSelectedMeal(meal);
    setFoodChatOpen(true);
  }

  function openQuickAdd(meal: MealType = "breakfast") {
    setSelectedMeal(meal);
    setQuickAddOpen(true);
  }

  async function handleLogWeight() {
    setSubmitting(true);
    try {
      const response = await fetch("/api/weight-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: summary?.date,
          weight: Number(weightValue),
        }),
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error ?? "Failed to log weight");
      }

      toast.success("Weight logged!");
      setModal(null);
      await loadDashboard();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to log weight");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogWater() {
    try {
      const response = await fetch("/api/water-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: summary?.date }),
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error ?? "Failed to log water");
      }

      toast.success("Water logged!");
      await loadDashboard();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to log water");
    }
  }

  const displayName = profile?.name ?? userName;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 to-background">
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <AppLogo href="/dashboard" />
          <div className="flex items-center gap-2">
            <NotificationBell />
            <form action="/api/auth/signout" method="post">
              <Button type="submit" variant="outline" size="sm" className="border-emerald-200">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 pb-24">
        <div>
          <h1 className="text-2xl font-bold text-emerald-900">
            {displayName ? `Salam, ${displayName}` : "Dashboard"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Today&apos;s overview (آج کا جائزہ)
          </p>
        </div>

        {loading || !summary ? (
          <DashboardSkeleton />
        ) : (
          <>
            <StreakWidget />

            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <SummaryCard>
                <ProgressRing
                  value={summary.caloriesConsumed}
                  max={summary.caloriesTarget}
                  label="Calories (کیلوریز)"
                  sublabel="Consumed / Target"
                />
              </SummaryCard>
              <SummaryCard>
                <div className="flex flex-col items-center justify-center py-2 text-center">
                  <Activity className="mb-2 size-8 text-emerald-500" />
                  <p className="text-2xl font-bold text-emerald-700">
                    {summary.caloriesBurned}
                  </p>
                  <p className="text-xs font-medium">Burned (جلائی)</p>
                </div>
              </SummaryCard>
              <SummaryCard>
                <div className="flex flex-col items-center justify-center py-2 text-center">
                  <Utensils className="mb-2 size-8 text-emerald-500" />
                  <p
                    className={cn(
                      "text-2xl font-bold",
                      summary.netCalories > summary.caloriesTarget
                        ? "text-amber-600"
                        : "text-emerald-700"
                    )}
                  >
                    {summary.netCalories}
                  </p>
                  <p className="text-xs font-medium">Net (خالص)</p>
                </div>
              </SummaryCard>
              <SummaryCard>
                <div className="flex flex-col items-center justify-center py-2 text-center">
                  <Droplets className="mb-2 size-8 text-emerald-500" />
                  <p className="text-2xl font-bold text-emerald-700">
                    {summary.waterGlasses}/{summary.waterTarget}
                  </p>
                  <p className="text-xs font-medium">Water (پانی)</p>
                </div>
              </SummaryCard>
            </div>

            {/* Macro breakdown */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  Macro Breakdown (میکرو غذائیات)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <MacroBars
                  consumed={summary.macrosConsumed}
                  target={summary.macrosTarget}
                />
              </CardContent>
            </Card>

            {/* Exercise summary */}
            <ExerciseSummaryWidget
              logs={summary.exerciseLogs}
              totalCaloriesBurned={summary.caloriesBurned}
              totalDurationMinutes={summary.exerciseDurationMinutes}
            />

            {/* Food log */}
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-emerald-900">
                Today&apos;s Food Log (آج کا کھانا)
              </h2>
              {MEALS.map((meal) => {
                const items = summary.meals[meal.key];
                const mealCalories = items.reduce((sum, item) => sum + item.calories, 0);

                return (
                  <Card key={meal.key} className="border-emerald-100 shadow-sm">
                    <CardContent className="p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <p className="font-medium">{meal.labelEn}</p>
                          <p className="text-xs text-muted-foreground">{meal.labelUr}</p>
                        </div>
                        <span className="text-sm font-semibold text-emerald-600">
                          {mealCalories} kcal
                        </span>
                      </div>

                      {items.length === 0 ? (
                        <p className="mb-3 text-sm text-muted-foreground">
                          No items logged yet
                        </p>
                      ) : (
                        <ul className="mb-3 space-y-2">
                          {items.map((item, index) => (
                            <li
                              key={`${item.name}-${index}`}
                              className="flex items-center justify-between rounded-lg bg-emerald-50/60 px-3 py-2 text-sm"
                            >
                              <span>{item.name}</span>
                              <span className="font-medium text-emerald-700">
                                {item.calories} kcal
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="flex-1 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          onClick={() => openQuickAdd(meal.key)}
                        >
                          <Utensils className="size-4" />
                          Quick Add
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="flex-1 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          onClick={() => openFoodChat(meal.key)}
                        >
                          <Plus className="size-4" />
                          Chat
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </section>

            {/* Quick actions */}
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-emerald-900">
                Quick Actions (فوری اقدامات)
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Button
                  className="col-span-2 h-auto flex-col gap-1 bg-emerald-600 py-4 hover:bg-emerald-700"
                  onClick={() => openQuickAdd()}
                >
                  <Utensils className="size-5" />
                  <span>Quick Add Food</span>
                  <span className="text-xs opacity-80">(فوری کھانا شامل کریں)</span>
                </Button>
                <Button
                  variant="outline"
                  className="col-span-2 h-auto flex-col gap-1 border-emerald-200 py-4 hover:bg-emerald-50 sm:col-span-2"
                  onClick={() => openFoodChat()}
                >
                  <MessageSquarePlus className="size-5 text-emerald-600" />
                  <span>Log Food via Chat</span>
                  <span className="text-xs text-muted-foreground">(چیٹ سے کھانا درج کریں)</span>
                </Button>
                <Link
                  href="/dashboard/exercise"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-auto flex-col gap-1 border-emerald-200 py-3"
                  )}
                >
                  <Activity className="size-4 text-emerald-600" />
                  <span className="text-xs">Log Exercise</span>
                </Link>
                <Button
                  variant="outline"
                  className="h-auto flex-col gap-1 border-emerald-200 py-3"
                  onClick={() => {
                    setWeightValue(String(profile?.weight ?? ""));
                    setModal("weight");
                  }}
                >
                  <Scale className="size-4 text-emerald-600" />
                  <span className="text-xs">Log Weight</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto flex-col gap-1 border-emerald-200 py-3"
                  onClick={handleLogWater}
                >
                  <Droplets className="size-4 text-emerald-600" />
                  <span className="text-xs">Log Water</span>
                </Button>
              </div>
            </section>

            {/* Weight trend */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  Weight Trend (وزن کا رجحان)
                </CardTitle>
                <p className="text-xs text-muted-foreground">Last 7 days</p>
              </CardHeader>
              <CardContent>
                <WeightTrendChart data={summary.weightTrend} />
              </CardContent>
            </Card>
          </>
        )}
      </main>

      {/* Food modals */}
      {summary && (
        <>
          <FoodChatModal
            open={foodChatOpen}
            onClose={() => setFoodChatOpen(false)}
            onSaved={loadDashboard}
            meal={selectedMeal}
            date={summary.date}
          />
          <QuickAdd
            open={quickAddOpen}
            onClose={() => setQuickAddOpen(false)}
            onSaved={loadDashboard}
            meal={selectedMeal}
            date={summary.date}
          />
        </>
      )}

      {/* Other modals */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-emerald-900">
                {modal === "weight" && "Log Weight (وزن)"}
              </h3>
              <button type="button" onClick={() => setModal(null)} aria-label="Close">
                <X className="size-5 text-muted-foreground" />
              </button>
            </div>

            {modal === "weight" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Weight (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={weightValue}
                    onChange={(e) => setWeightValue(e.target.value)}
                  />
                </div>
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                  disabled={submitting}
                  onClick={handleLogWeight}
                >
                  {submitting ? "Saving..." : "Save Weight"}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ children }: { children: React.ReactNode }) {
  return (
    <Card className="border-emerald-100 shadow-sm">
      <CardContent className="flex items-center justify-center p-4">
        {children}
      </CardContent>
    </Card>
  );
}
