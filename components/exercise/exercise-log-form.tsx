"use client";

import { useMemo, useState } from "react";
import { Loader2, Minus, Plus } from "lucide-react";
import type { ExerciseActivityId, ExerciseIntensity } from "@/lib/exercise/calories";
import {
  calculateExerciseCalories,
  formatExercisePreview,
} from "@/lib/exercise/calories";
import {
  EXERCISE_ACTIVITIES,
  getActivityLabel,
  INTENSITY_OPTIONS,
} from "@/lib/exercise/activities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ExerciseLogFormProps {
  weightKg: number;
  date: string;
  onSaved: () => void;
}

export function ExerciseLogForm({ weightKg, date, onSaved }: ExerciseLogFormProps) {
  const [activity, setActivity] = useState<ExerciseActivityId>("walking");
  const [intensity, setIntensity] = useState<ExerciseIntensity>("moderate");
  const [duration, setDuration] = useState(30);
  const [steps, setSteps] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stepsNumber = steps.trim() ? Number(steps) : undefined;

  const previewCalories = useMemo(() => {
    if (weightKg <= 0 || duration <= 0) return 0;
    return calculateExerciseCalories({
      activity,
      intensity,
      durationMinutes: duration,
      weightKg,
      steps: stepsNumber,
    });
  }, [activity, intensity, duration, weightKg, stepsNumber]);

  const previewText = formatExercisePreview(
    getActivityLabel(activity),
    duration,
    previewCalories
  );

  function adjustDuration(delta: number) {
    setDuration((current) => Math.max(1, Math.min(600, current + delta)));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);

    try {
      const response = await fetch("/api/exercise-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          activity,
          intensity,
          duration,
          steps: stepsNumber,
          caloriesBurned: previewCalories,
          weightKg,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Failed to save exercise");
      }

      setSteps("");
      setDuration(30);
      onSaved();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Failed to save exercise"
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Activity selector */}
      <div className="space-y-2">
        <Label>Activity (سرگرمی)</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EXERCISE_ACTIVITIES.map((option) => {
            const Icon = option.icon;
            const selected = activity === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setActivity(option.id)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition-colors",
                  selected
                    ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                    : "border-emerald-100 bg-white hover:bg-emerald-50/50"
                )}
              >
                <Icon className={cn("size-6", selected ? "text-emerald-600" : "text-emerald-400")} />
                <span className="text-xs font-medium">{option.labelEn}</span>
                <span className="text-[10px] text-muted-foreground">{option.labelUr}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Duration */}
      <div className="space-y-2">
        <Label>Duration (minutes) · دورانیہ</Label>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="border-emerald-200"
            onClick={() => adjustDuration(-5)}
          >
            <Minus className="size-4" />
          </Button>
          <Input
            type="number"
            min={1}
            max={600}
            value={duration}
            onChange={(e) => setDuration(Math.max(1, Number(e.target.value) || 1))}
            className="text-center border-emerald-200"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="border-emerald-200"
            onClick={() => adjustDuration(5)}
          >
            <Plus className="size-4" />
          </Button>
        </div>
      </div>

      {/* Intensity */}
      <div className="space-y-2">
        <Label>Intensity (شدت)</Label>
        <div className="grid grid-cols-3 gap-2">
          {INTENSITY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setIntensity(option.value)}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm transition-colors",
                intensity === option.value
                  ? "border-emerald-500 bg-emerald-600 text-white"
                  : "border-emerald-100 bg-white hover:bg-emerald-50"
              )}
            >
              {option.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Steps (walking only) */}
      {activity === "walking" && (
        <div className="space-y-2">
          <Label>Steps (optional) · قدم</Label>
          <Input
            type="number"
            min={0}
            placeholder="e.g. 5000"
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
            className="border-emerald-200"
          />
          <p className="text-xs text-muted-foreground">
            Formula: steps × 0.04 × (weight/70) kcal — uses higher of duration or steps estimate
          </p>
        </div>
      )}

      {/* Preview */}
      <div className="rounded-xl bg-emerald-600 px-4 py-3 text-white">
        <p className="text-sm text-emerald-100">Preview (تخمینہ)</p>
        <p className="text-lg font-semibold">{previewText}</p>
      </div>

      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <Button
        type="submit"
        className="w-full bg-emerald-600 hover:bg-emerald-700"
        disabled={isSaving || previewCalories <= 0}
      >
        {isSaving ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Saving...
          </>
        ) : (
          "Save Exercise (محفوظ کریں)"
        )}
      </Button>
    </form>
  );
}
