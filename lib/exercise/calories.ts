export type ExerciseActivityId =
  | "walking"
  | "running"
  | "cycling"
  | "gym"
  | "swimming"
  | "cricket"
  | "home_workout";

export type ExerciseIntensity = "light" | "moderate" | "intense";

/** MET values by activity and intensity (Pakistani lifestyle activities) */
export const EXERCISE_MET_BY_INTENSITY: Record<
  ExerciseActivityId,
  Record<ExerciseIntensity, number>
> = {
  walking: { light: 2.5, moderate: 3.5, intense: 4.8 },
  running: { light: 6.0, moderate: 7.0, intense: 9.0 },
  cycling: { light: 4.0, moderate: 6.0, intense: 8.0 },
  gym: { light: 3.5, moderate: 5.0, intense: 6.5 },
  swimming: { light: 4.5, moderate: 6.0, intense: 8.0 },
  cricket: { light: 3.5, moderate: 4.5, intense: 6.0 },
  home_workout: { light: 3.0, moderate: 4.0, intense: 5.5 },
};

export function getExerciseMet(
  activity: ExerciseActivityId,
  intensity: ExerciseIntensity
): number {
  return EXERCISE_MET_BY_INTENSITY[activity][intensity];
}

/**
 * Calories burned using MET formula:
 * kcal = MET × weight_kg × (duration_min / 60)
 */
export function estimateCaloriesFromMet(
  met: number,
  weightKg: number,
  durationMinutes: number
): number {
  if (durationMinutes <= 0 || weightKg <= 0) return 0;
  return Math.round((met * weightKg * durationMinutes) / 60);
}

/**
 * Steps-based burn (walking):
 * steps × 0.04 × (weight_kg / 70) = kcal
 */
export function calculateStepsCalories(steps: number, weightKg: number): number {
  if (steps <= 0 || weightKg <= 0) return 0;
  return Math.round(steps * 0.04 * (weightKg / 70));
}

export interface ExerciseCalorieInput {
  activity: ExerciseActivityId;
  intensity: ExerciseIntensity;
  durationMinutes: number;
  weightKg: number;
  steps?: number;
}

export function calculateExerciseCalories(input: ExerciseCalorieInput): number {
  const met = getExerciseMet(input.activity, input.intensity);
  const fromMet = estimateCaloriesFromMet(
    met,
    input.weightKg,
    input.durationMinutes
  );

  if (input.activity === "walking" && input.steps && input.steps > 0) {
    const fromSteps = calculateStepsCalories(input.steps, input.weightKg);
    return Math.max(fromMet, fromSteps);
  }

  return fromMet;
}

export function formatExercisePreview(
  activityLabel: string,
  durationMinutes: number,
  calories: number
): string {
  return `${durationMinutes} min ${activityLabel.toLowerCase()} = ~${calories} kcal burned`;
}
