import type { ActivityLevel, Gender, Goal, Macros } from "@/types";

/** Mifflin-St Jeor activity multipliers (PAL factors) */
const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
  extra_active: 1.9,
};

const GOAL_CALORIE_ADJUSTMENTS: Record<Goal, number> = {
  lose_weight: -500,
  maintain: 0,
  gain_weight: 500,
  build_muscle: 500,
};

const MIN_CALORIES_BY_GENDER: Record<Gender, number> = {
  female: 1200,
  male: 1500,
  other: 1350,
};

export type CalorieBurnActivity = "walking" | "running" | "cycling" | "gym";

const CALORIE_BURN_MET: Record<CalorieBurnActivity, number> = {
  walking: 3.5,
  running: 9.8,
  cycling: 7.5,
  gym: 6.0,
};

export interface ProfileMetricsInput {
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activityLevel: ActivityLevel;
  goal: Goal;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  targetCalories: number;
  macros: Macros;
}

/**
 * Mifflin-St Jeor BMR (kcal/day)
 * Male:   (10 × weight_kg) + (6.25 × height_cm) - (5 × age) + 5
 * Female: (10 × weight_kg) + (6.25 × height_cm) - (5 × age) - 161
 */
export function calculateBmr(input: ProfileMetricsInput): number {
  const { age, gender, height, weight } = input;

  if (gender === "male") {
    return 10 * weight + 6.25 * height - 5 * age + 5;
  }

  if (gender === "female") {
    return 10 * weight + 6.25 * height - 5 * age - 161;
  }

  const maleBmr = 10 * weight + 6.25 * height - 5 * age + 5;
  const femaleBmr = 10 * weight + 6.25 * height - 5 * age - 161;
  return (maleBmr + femaleBmr) / 2;
}

/** TDEE = BMR × activity multiplier */
export function calculateTdee(input: ProfileMetricsInput): number {
  const bmr = calculateBmr(input);
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activityLevel]);
}

function getMinimumCalories(gender: Gender): number {
  return MIN_CALORIES_BY_GENDER[gender];
}

/**
 * Goal adjustments:
 * - Weight loss: TDEE - 500 (floor: 1200 women / 1500 men)
 * - Weight gain: TDEE + 500
 * - Maintenance: TDEE
 */
export function calculateTargetCalories(input: ProfileMetricsInput): number {
  const tdee = calculateTdee(input);
  const adjusted = tdee + GOAL_CALORIE_ADJUSTMENTS[input.goal];
  const floor = getMinimumCalories(input.gender);

  if (input.goal === "lose_weight") {
    return Math.max(floor, Math.round(adjusted));
  }

  return Math.round(adjusted);
}

export function calculateOnboardingMacros(targetCalories: number): Macros {
  return {
    protein: Math.round((targetCalories * 0.3) / 4),
    carbs: Math.round((targetCalories * 0.45) / 4),
    fat: Math.round((targetCalories * 0.25) / 9),
  };
}

export function calculateMacroTargets(
  targetCalories: number,
  goal: Goal
): Macros {
  if (goal === "lose_weight" || goal === "gain_weight" || goal === "maintain") {
    return calculateOnboardingMacros(targetCalories);
  }

  return calculateOnboardingMacros(targetCalories);
}

export function calculateNutritionTargets(
  input: ProfileMetricsInput
): NutritionTargets {
  const bmr = Math.round(calculateBmr(input));
  const tdee = calculateTdee(input);
  const targetCalories = calculateTargetCalories(input);
  const macros = calculateMacroTargets(targetCalories, input.goal);

  return { bmr, tdee, targetCalories, macros };
}

export function feetInchesToCm(feet: number, inches: number): number {
  const totalInches = feet * 12 + inches;
  return Number((totalInches * 2.54).toFixed(1));
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet, inches: inches === 12 ? 0 : inches };
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function sumFoodLogMacros(
  items: Array<{ protein: number; carbs: number; fat: number }>
): Macros {
  return items.reduce(
    (totals, item) => ({
      protein: totals.protein + item.protein,
      carbs: totals.carbs + item.carbs,
      fat: totals.fat + item.fat,
    }),
    { protein: 0, carbs: 0, fat: 0 }
  );
}

/**
 * Calories burned using MET formula:
 * kcal = (MET × weight_kg × minutes) / 60
 */
export function estimateCaloriesBurned(
  met: number,
  weightKg: number,
  durationMinutes: number
): number {
  return Math.round((met * weightKg * durationMinutes) / 60);
}

/** Calories burned for common activities (walking, running, cycling, gym) */
export function calculateCaloriesBurned(
  activity: CalorieBurnActivity | string,
  minutes: number,
  weightKg: number
): number {
  const key = activity.toLowerCase().trim() as CalorieBurnActivity;
  const aliases: Record<string, CalorieBurnActivity> = {
    walk: "walking",
    run: "running",
    cycle: "cycling",
    biking: "cycling",
    strength_training: "gym",
    workout: "gym",
  };

  const resolved = CALORIE_BURN_MET[key]
    ? key
    : aliases[key] ?? "walking";

  const met = CALORIE_BURN_MET[resolved];
  return estimateCaloriesBurned(met, weightKg, minutes);
}

export const EXERCISE_MET_VALUES: Record<string, number> = {
  walking: 3.5,
  running: 9.8,
  cycling: 7.5,
  gym: 6.0,
  swimming: 8.0,
  yoga: 2.5,
  strength_training: 6.0,
  cricket: 5.0,
  football: 7.0,
};

export const ACTIVITY_LEVEL_OPTIONS = [
  {
    value: "sedentary" as ActivityLevel,
    labelEn: "Sedentary",
    labelUr: "بیہد کم سرگرم",
    descriptionEn: "Office job, little or no exercise",
    descriptionUr: "دفتری کام، ورزش نہیں",
  },
  {
    value: "light" as ActivityLevel,
    labelEn: "Lightly Active",
    labelUr: "ہلکی سرگرم",
    descriptionEn: "Light exercise 1-3 days/week",
    descriptionUr: "ہفتے میں 1-3 دن ہلکی ورزش",
  },
  {
    value: "moderate" as ActivityLevel,
    labelEn: "Moderately Active",
    labelUr: "درمیانی سرگرم",
    descriptionEn: "Moderate exercise 3-5 days/week",
    descriptionUr: "ہفتے میں 3-5 دن ورزش",
  },
  {
    value: "active" as ActivityLevel,
    labelEn: "Very Active",
    labelUr: "بہت سرگرم",
    descriptionEn: "Hard exercise 6-7 days/week",
    descriptionUr: "ہفتے میں 6-7 دن سخت ورزش",
  },
  {
    value: "extra_active" as ActivityLevel,
    labelEn: "Extra Active",
    labelUr: "انتہائی سرگرم",
    descriptionEn: "Physical job + daily gym",
    descriptionUr: "جسمانی کام + روزانہ جم",
  },
] as const;

export const GOAL_OPTIONS = [
  {
    value: "lose_weight" as Goal,
    labelEn: "Weight Loss",
    labelUr: "وزن کم کریں",
    descriptionEn: "500 kcal deficit · ~0.5 kg/week safe loss",
    descriptionUr: "500 کیلوری کم · ~0.5 کلو محفوظ کمی",
  },
  {
    value: "gain_weight" as Goal,
    labelEn: "Weight Gain",
    labelUr: "وزن بڑھائیں",
    descriptionEn: "500 kcal surplus for healthy gain",
    descriptionUr: "500 کیلوری surplus صحت مند اضافہ",
  },
  {
    value: "maintain" as Goal,
    labelEn: "Maintenance",
    labelUr: "وزن برقرار",
    descriptionEn: "Daily target equals your TDEE",
    descriptionUr: "روزانہ TDEE کے برابر ہدف",
  },
] as const;
