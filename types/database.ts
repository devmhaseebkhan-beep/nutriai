import type {
  ActivityLevel,
  BadgeId,
  ExerciseLog,
  FamilyMember,
  FoodItem,
  FoodLog,
  GamificationEventKind,
  Gender,
  Goal,
  Macros,
  NotificationChannel,
  NotificationKind,
  NotificationPreferences,
  UserProfile,
  WeightLog,
} from "@/types";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          name: string | null;
          age: number;
          gender: Gender;
          height: number;
          weight: number;
          activity_level: ActivityLevel;
          goal: Goal;
          target_weight: number | null;
          timeline_weeks: number | null;
          bmr: number | null;
          tdee: number | null;
          target_calories: number | null;
          macros: Macros | null;
          onboarding_completed: boolean;
          nutriai_code: string | null;
          whatsapp_number: string | null;
          notification_preferences: NotificationPreferences | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name?: string | null;
          age: number;
          gender: Gender;
          height: number;
          weight: number;
          activity_level: ActivityLevel;
          goal: Goal;
          target_weight?: number | null;
          timeline_weeks?: number | null;
          bmr?: number | null;
          tdee?: number | null;
          target_calories?: number | null;
          macros?: Macros | null;
          onboarding_completed?: boolean;
          nutriai_code?: string | null;
          whatsapp_number?: string | null;
          notification_preferences?: NotificationPreferences | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string | null;
          age?: number;
          gender?: Gender;
          height?: number;
          weight?: number;
          activity_level?: ActivityLevel;
          goal?: Goal;
          target_weight?: number | null;
          timeline_weeks?: number | null;
          bmr?: number | null;
          tdee?: number | null;
          target_calories?: number | null;
          macros?: Macros | null;
          onboarding_completed?: boolean;
          nutriai_code?: string | null;
          whatsapp_number?: string | null;
          notification_preferences?: NotificationPreferences | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      food_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          items: FoodItem[];
          total_calories: number;
          macros: Macros;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          items?: FoodItem[];
          total_calories?: number;
          macros?: Macros;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          items?: FoodItem[];
          total_calories?: number;
          macros?: Macros;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      exercise_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          activity: string;
          duration: number;
          calories_burned: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          activity: string;
          duration: number;
          calories_burned?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          activity?: string;
          duration?: number;
          calories_burned?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      weight_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          weight: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          weight: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          weight?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      water_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          glasses: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          glasses?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          glasses?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      whatsapp_users: {
        Row: {
          id: string;
          phone: string;
          user_id: string | null;
          state:
            | "idle"
            | "awaiting_mode"
            | "awaiting_family_code"
            | "caregiver_active";
          active_managed_user_id: string | null;
          managed_user_ids: string[];
          last_message_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          phone: string;
          user_id?: string | null;
          state?:
            | "idle"
            | "awaiting_mode"
            | "awaiting_family_code"
            | "caregiver_active";
          active_managed_user_id?: string | null;
          managed_user_ids?: string[];
          last_message_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          phone?: string;
          user_id?: string | null;
          state?:
            | "idle"
            | "awaiting_mode"
            | "awaiting_family_code"
            | "caregiver_active";
          active_managed_user_id?: string | null;
          managed_user_ids?: string[];
          last_message_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          kind: NotificationKind;
          channel: NotificationChannel;
          title: string;
          body: string;
          sent_at: string;
          read: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: NotificationKind;
          channel: NotificationChannel;
          title: string;
          body: string;
          sent_at?: string;
          read?: boolean;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: NotificationKind;
          channel?: NotificationChannel;
          title?: string;
          body?: string;
          sent_at?: string;
          read?: boolean;
        };
        Relationships: [];
      };
      streaks: {
        Row: {
          user_id: string;
          current_streak: number;
          longest_streak: number;
          last_log_date: string | null;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          current_streak?: number;
          longest_streak?: number;
          last_log_date?: string | null;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          current_streak?: number;
          longest_streak?: number;
          last_log_date?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_badges: {
        Row: {
          id: string;
          user_id: string;
          badge_id: BadgeId;
          awarded_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          badge_id: BadgeId;
          awarded_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          badge_id?: BadgeId;
          awarded_at?: string;
        };
        Relationships: [];
      };
      points_ledger: {
        Row: {
          id: string;
          user_id: string;
          kind: GamificationEventKind;
          points: number;
          metadata: Record<string, unknown> | null;
          awarded_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: GamificationEventKind;
          points: number;
          metadata?: Record<string, unknown> | null;
          awarded_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: GamificationEventKind;
          points?: number;
          metadata?: Record<string, unknown> | null;
          awarded_at?: string;
        };
        Relationships: [];
      };
      family_members: {
        Row: {
          id: string;
          caregiver_id: string;
          name: string;
          age: number;
          gender: Gender;
          height: number;
          weight: number;
          activity_level: ActivityLevel;
          goal: Goal;
          relationship: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          caregiver_id: string;
          name: string;
          age: number;
          gender: Gender;
          height: number;
          weight: number;
          activity_level: ActivityLevel;
          goal: Goal;
          relationship?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          caregiver_id?: string;
          name?: string;
          age?: number;
          gender?: Gender;
          height?: number;
          weight?: number;
          activity_level?: ActivityLevel;
          goal?: Goal;
          relationship?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export function mapProfileRow(
  row: Database["public"]["Tables"]["profiles"]["Row"]
): UserProfile {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name ?? undefined,
    age: row.age,
    gender: row.gender,
    height: row.height,
    weight: row.weight,
    activityLevel: row.activity_level,
    goal: row.goal,
    targetWeight: row.target_weight ?? undefined,
    timelineWeeks: row.timeline_weeks ?? undefined,
    bmr: row.bmr ?? undefined,
    tdee: row.tdee ?? undefined,
    targetCalories: row.target_calories ?? undefined,
    macros: row.macros ?? undefined,
    onboardingCompleted: row.onboarding_completed,
    nutriaiCode: row.nutriai_code,
    whatsappNumber: row.whatsapp_number,
    notificationPreferences: row.notification_preferences ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapFoodLogRow(
  row: Database["public"]["Tables"]["food_logs"]["Row"]
): FoodLog {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    items: row.items,
    totalCalories: row.total_calories,
    macros: row.macros,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapExerciseLogRow(
  row: Database["public"]["Tables"]["exercise_logs"]["Row"]
): ExerciseLog {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    activity: row.activity,
    duration: row.duration,
    caloriesBurned: row.calories_burned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapWeightLogRow(
  row: Database["public"]["Tables"]["weight_logs"]["Row"]
): WeightLog {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    weight: row.weight,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapFamilyMemberRow(
  row: Database["public"]["Tables"]["family_members"]["Row"]
): FamilyMember {
  return {
    id: row.id,
    caregiverId: row.caregiver_id,
    name: row.name,
    age: row.age,
    gender: row.gender,
    height: row.height,
    weight: row.weight,
    activityLevel: row.activity_level,
    goal: row.goal,
    relationship: row.relationship ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
