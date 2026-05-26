import type { LucideIcon } from "lucide-react";
import {
  Bike,
  Circle,
  Dumbbell,
  Footprints,
  Home,
  User,
  Waves,
} from "lucide-react";
import type { ExerciseActivityId } from "@/lib/exercise/calories";

export interface ExerciseActivityOption {
  id: ExerciseActivityId;
  labelEn: string;
  labelUr: string;
  icon: LucideIcon;
}

export const EXERCISE_ACTIVITIES: ExerciseActivityOption[] = [
  {
    id: "walking",
    labelEn: "Walking",
    labelUr: "چہل قدمی",
    icon: Footprints,
  },
  {
    id: "running",
    labelEn: "Running",
    labelUr: "دوڑ",
    icon: User,
  },
  {
    id: "cycling",
    labelEn: "Cycling",
    labelUr: "سائیکل",
    icon: Bike,
  },
  {
    id: "gym",
    labelEn: "Gym / Weights",
    labelUr: "جم / وزن",
    icon: Dumbbell,
  },
  {
    id: "swimming",
    labelEn: "Swimming",
    labelUr: "تیراکی",
    icon: Waves,
  },
  {
    id: "cricket",
    labelEn: "Cricket / Sports",
    labelUr: "کرکٹ / کھیل",
    icon: Circle,
  },
  {
    id: "home_workout",
    labelEn: "Home Workout",
    labelUr: "گھر کی ورزش",
    icon: Home,
  },
];

export const INTENSITY_OPTIONS = [
  { value: "light" as const, labelEn: "Light", labelUr: "ہلکی" },
  { value: "moderate" as const, labelEn: "Moderate", labelUr: "درمیانی" },
  { value: "intense" as const, labelEn: "Intense", labelUr: "سخت" },
];

export function getActivityLabel(activityId: ExerciseActivityId): string {
  return (
    EXERCISE_ACTIVITIES.find((activity) => activity.id === activityId)?.labelEn ??
    activityId
  );
}

export function formatActivityDisplay(activity: string): string {
  const match = EXERCISE_ACTIVITIES.find((item) => item.id === activity);
  if (match) return match.labelEn;
  return activity.replace(/_/g, " ");
}
