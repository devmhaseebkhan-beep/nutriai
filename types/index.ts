export type Gender = "male" | "female" | "other";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active"
  | "extra_active";

export type Goal = "lose_weight" | "maintain" | "gain_weight" | "build_muscle";

export interface Macros {
  protein: number;
  carbs: number;
  fat: number;
}

export interface UserProfile {
  id: string;
  userId: string;
  name?: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  targetWeight?: number;
  timelineWeeks?: number;
  bmr?: number;
  tdee?: number;
  targetCalories?: number;
  macros?: Macros;
  onboardingCompleted?: boolean;
  nutriaiCode?: string | null;
  whatsappNumber?: string | null;
  notificationPreferences?: NotificationPreferences;
  createdAt?: string;
  updatedAt?: string;
}

export type NotificationKind =
  | "breakfast_reminder"
  | "lunch_reminder"
  | "dinner_reminder"
  | "water_reminder"
  | "weekly_report"
  | "near_target"
  | "exercise_missed";

export type NotificationChannel = "in_app" | "whatsapp";

export interface NotificationPreferences {
  enabled: boolean;
  silentMode: boolean;
  breakfastTime: string;
  lunchTime: string;
  dinnerTime: string;
  waterIntervalHours: number;
  weeklyReport: boolean;
  channels: {
    inApp: boolean;
    whatsapp: boolean;
  };
}

export interface NotificationEntry {
  id: string;
  userId: string;
  kind: NotificationKind;
  channel: NotificationChannel;
  title: string;
  body: string;
  sentAt: string;
  read: boolean;
}

export type GamificationEventKind =
  | "food_log"
  | "exercise_log"
  | "weight_log"
  | "water_log"
  | "calorie_target_hit"
  | "streak_bonus";

export type BadgeId =
  | "pehla_qadam"
  | "hafte_ki_aag"
  | "teen_hafte"
  | "target_pe"
  | "active_banda"
  | "pehla_kg"
  | "paani_wala"
  | "ramadan_warrior";

export interface BadgeDefinition {
  id: BadgeId;
  emoji: string;
  nameEn: string;
  nameUr: string;
  descriptionEn: string;
  descriptionUr: string;
  points: number;
}

export interface UserBadge {
  id: string;
  userId: string;
  badgeId: BadgeId;
  awardedAt: string;
}

export interface UserStreak {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastLogDate: string | null;
  updatedAt: string;
}

export interface PointsEntry {
  id: string;
  userId: string;
  kind: GamificationEventKind;
  points: number;
  metadata?: Record<string, unknown>;
  awardedAt: string;
}

export interface GamificationState {
  streak: UserStreak;
  totalPoints: number;
  weeklyPoints: number;
  badges: Array<{
    badge: BadgeDefinition;
    earned: boolean;
    awardedAt?: string;
  }>;
  recentEvents: PointsEntry[];
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";

export interface FoodItem {
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meal?: MealType;
}

export type FoodConfidence = "high" | "medium" | "low";

export interface ParsedFoodItem {
  name: string;
  nameUrdu: string;
  quantity: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: FoodConfidence;
}

export interface ParseFoodResponse {
  items: ParsedFoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  message: string;
}

export interface FoodLog {
  id: string;
  userId: string;
  date: string;
  items: FoodItem[];
  totalCalories: number;
  macros: Macros;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExerciseLog {
  id: string;
  userId: string;
  date: string;
  activity: string;
  duration: number;
  caloriesBurned: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface WeightLog {
  id: string;
  userId: string;
  date: string;
  weight: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface WaterLog {
  id: string;
  userId: string;
  date: string;
  glasses: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DashboardSummary {
  date: string;
  caloriesConsumed: number;
  caloriesTarget: number;
  caloriesBurned: number;
  netCalories: number;
  waterGlasses: number;
  waterTarget: number;
  macrosConsumed: Macros;
  macrosTarget: Macros;
  meals: Record<MealType, FoodItem[]>;
  weightTrend: Array<{ date: string; weight: number; label: string }>;
  exerciseLogs: ExerciseLog[];
  exerciseDurationMinutes: number;
}

export interface FamilyMember {
  id: string;
  caregiverId: string;
  name: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  relationship?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: unknown;
}

export interface ApiSuccessResponse<T> {
  data: T;
}
