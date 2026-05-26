import { calculateNutritionTargets } from "@/lib/calculations";
import { getTodayDateString } from "@/lib/date";
import { useFakeDb } from "@/lib/db/config";
import {
  addManagedUserAsync,
  appendFoodItemsAsync,
  getProfileByNutriaiCodeAsync,
  getProfileByUserIdAsync,
  insertExerciseLogAsync,
  setProfileWhatsappNumberAsync,
  setWhatsappStateAsync,
  upsertWhatsappUserAsync,
} from "@/lib/db/repositories-async";
import {
  getFakeDashboardSummary,
  getDashboardSummaryAdmin,
} from "@/lib/dashboard-data";
import {
  calculateExerciseCalories,
  type ExerciseActivityId,
} from "@/lib/exercise/calories";
import { getActivityLabel } from "@/lib/exercise/activities";
import { parsePakistaniFoodWithGemini } from "@/lib/gemini";
import { buildFallbackParseResponse } from "@/lib/food/parse-fallback";
import { validateParseFoodResponse } from "@/lib/food/parse-validation";
import {
  FAMILY_CODE_PROMPT,
  REGISTRATION_HINT,
  UNKNOWN_COMMAND_MESSAGE,
  WELCOME_MESSAGE,
  formatCaregiverSuggestion,
  formatExerciseLoggedMessage,
  formatFoodLoggedMessage,
  formatStatusMessage,
} from "@/lib/whatsapp/messages";
import {
  detectIntent,
  parseExerciseText,
  parseFamilyCodeMessage,
  type ExerciseParseResult,
} from "@/lib/whatsapp/intent";
import { mapProfileRow } from "@/types/database";
import type { FoodItem, UserProfile } from "@/types";
import type { FakeWhatsAppUser } from "@/lib/db/fake-store";

export interface FlowResult {
  reply: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function loadUserProfile(userId: string): Promise<UserProfile | null> {
  const row = await getProfileByUserIdAsync(userId);
  return row ? mapProfileRow(row) : null;
}

function effectiveUserId(conversation: FakeWhatsAppUser): string | null {
  if (
    conversation.state === "caregiver_active" &&
    conversation.active_managed_user_id
  ) {
    return conversation.active_managed_user_id;
  }
  return conversation.user_id;
}

async function loadDashboard(userId: string, date?: string) {
  if (useFakeDb()) return getFakeDashboardSummary(userId, date);
  return getDashboardSummaryAdmin(userId, date);
}

async function parseFood(text: string) {
  try {
    const raw = await parsePakistaniFoodWithGemini(text);
    return validateParseFoodResponse(raw);
  } catch {
    return validateParseFoodResponse(buildFallbackParseResponse(text));
  }
}

// ---------------------------------------------------------------------------
// Registration / mode selection
// ---------------------------------------------------------------------------

export async function handleWelcome(phone: string): Promise<FlowResult> {
  await setWhatsappStateAsync(phone, "awaiting_mode");
  return { reply: WELCOME_MESSAGE };
}

export async function handleModeChoice(
  phone: string,
  message: string
): Promise<FlowResult | null> {
  const choice = message.trim();

  if (choice === "1" || /apne liye|self|khud/i.test(choice)) {
    await setWhatsappStateAsync(phone, "awaiting_family_code");
    return {
      reply:
        "Apna NutriAI code (6 digits) bhejein. Web app par profile par milta hai.\n" +
        "Example: *123456*",
    };
  }

  if (choice === "2" || /family|kisi aur/i.test(choice)) {
    await setWhatsappStateAsync(phone, "awaiting_family_code");
    return { reply: FAMILY_CODE_PROMPT };
  }

  return null;
}

export async function handleFamilyCode(
  phone: string,
  message: string,
  conversation: FakeWhatsAppUser
): Promise<FlowResult> {
  const parsed = parseFamilyCodeMessage(message);
  const codeOnly = /^\s*(\d{6})\s*$/.exec(message);

  if (!parsed && !codeOnly) {
    return {
      reply:
        "Format galat hai. Naam ke baad 6-digit code bhejein.\n" +
        "Example: *Haseeb 123456*\n" +
        "Ya sirf apna code: *123456*",
    };
  }

  const code = parsed?.code ?? codeOnly![1];
  const profileRow = await getProfileByNutriaiCodeAsync(code);

  if (!profileRow) {
    return {
      reply:
        "Yeh code valid nahi hai. Web app par profile open karke code dobara check karein.",
    };
  }

  const targetName = parsed?.name ?? profileRow.name ?? "Aap";

  if (!conversation.user_id) {
    await upsertWhatsappUserAsync(phone, {
      user_id: profileRow.user_id,
      state: "idle",
    });
    await setProfileWhatsappNumberAsync(profileRow.user_id, phone);
    return {
      reply:
        `\u2705 ${targetName} ke account se link ho gaya!\n\n` +
        `Ab aap mujhe message kar sakte hain:\n` +
        `\u2022 "2 roti aur daal" — food log\n` +
        `\u2022 "30 min walk ki" — exercise log\n` +
        `\u2022 "status" — aaj ka summary`,
    };
  }

  await addManagedUserAsync(phone, profileRow.user_id);
  return {
    reply:
      `\u2705 ${targetName} caregiver mode mein add ho gaye!\n\n` +
      `Ab aap pooch sakte hain:\n` +
      `\u2022 "${targetName} ko aaj lunch mein kya doon?"\n` +
      `\u2022 "${targetName} ka status"\n` +
      `\u2022 "${targetName} ne 1 roti khayi" (log on their behalf)`,
  };
}

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export async function handleStatus(
  conversation: FakeWhatsAppUser
): Promise<FlowResult> {
  const userId = effectiveUserId(conversation);
  if (!userId) return { reply: REGISTRATION_HINT };

  const result = await loadDashboard(userId);
  if (!result) {
    return {
      reply: "Profile nahi mila. Web app par onboarding complete karein.",
    };
  }

  return { reply: formatStatusMessage(result.profile, result.summary) };
}

// ---------------------------------------------------------------------------
// Caregiver meal suggestion
// ---------------------------------------------------------------------------

async function detectCaregiverTarget(
  message: string,
  conversation: FakeWhatsAppUser
): Promise<string | null> {
  const lower = message.toLowerCase();
  for (const managedId of conversation.managed_user_ids) {
    const profile = await getProfileByUserIdAsync(managedId);
    if (!profile?.name) continue;
    if (lower.includes(profile.name.toLowerCase())) {
      return managedId;
    }
  }
  return null;
}

export async function handleCaregiverSuggestion(
  message: string,
  conversation: FakeWhatsAppUser
): Promise<FlowResult | null> {
  const targetId =
    (await detectCaregiverTarget(message, conversation)) ??
    conversation.active_managed_user_id;
  if (!targetId) return null;

  if (!/kya\s+(doon|du|khilaun)|suggest|lunch|dinner|breakfast|snack/i.test(message)) {
    return null;
  }

  const result = await loadDashboard(targetId);
  if (!result) return null;

  const remaining = Math.max(
    0,
    result.summary.caloriesTarget -
      (result.summary.caloriesConsumed - result.summary.caloriesBurned)
  );

  return {
    reply: formatCaregiverSuggestion(
      result.profile.name ?? "Target",
      remaining
    ),
  };
}

// ---------------------------------------------------------------------------
// Food logging
// ---------------------------------------------------------------------------

export async function handleFoodLog(
  message: string,
  conversation: FakeWhatsAppUser
): Promise<FlowResult> {
  const userId = effectiveUserId(conversation);
  if (!userId) return { reply: REGISTRATION_HINT };

  const profileRow = await getProfileByUserIdAsync(userId);
  if (!profileRow) {
    return { reply: "Profile nahi mila. Web app par onboarding complete karein." };
  }

  const profile = mapProfileRow(profileRow);
  const targets =
    profile.targetCalories && profile.macros
      ? { targetCalories: profile.targetCalories }
      : calculateNutritionTargets({
          age: profile.age,
          gender: profile.gender,
          height: profile.height,
          weight: profile.weight,
          activityLevel: profile.activityLevel,
          goal: profile.goal,
        });

  const parsed = await parseFood(message);

  const foodItems: FoodItem[] = parsed.items.map((item) => ({
    name: item.nameUrdu ? `${item.name} (${item.nameUrdu})` : item.name,
    quantity: 1,
    unit: item.quantity,
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    meal: detectMeal(message),
  }));

  const date = getTodayDateString();
  await appendFoodItemsAsync(userId, date, foodItems);

  const summary = await loadDashboard(userId, date);
  const totalToday = summary?.summary.caloriesConsumed ?? parsed.totalCalories;

  const itemSummary = parsed.items
    .map((item) => `${item.name} (${item.quantity})`)
    .join(", ");

  return {
    reply: formatFoodLoggedMessage(
      itemSummary,
      parsed.totalCalories,
      totalToday,
      targets.targetCalories
    ),
  };
}

function detectMeal(message: string): FoodItem["meal"] {
  const lower = message.toLowerCase();
  if (/breakfast|nashta|subah/.test(lower)) return "breakfast";
  if (/lunch|dopahar|dophehr/.test(lower)) return "lunch";
  if (/dinner|raat/.test(lower)) return "dinner";
  if (/snack|chai\s*ke\s*saath/.test(lower)) return "snacks";

  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 21) return "dinner";
  return "snacks";
}

// ---------------------------------------------------------------------------
// Exercise logging
// ---------------------------------------------------------------------------

export async function handleExerciseLog(
  message: string,
  conversation: FakeWhatsAppUser
): Promise<FlowResult> {
  const userId = effectiveUserId(conversation);
  if (!userId) return { reply: REGISTRATION_HINT };

  const profileRow = await getProfileByUserIdAsync(userId);
  if (!profileRow) {
    return { reply: "Profile nahi mila. Web app par onboarding complete karein." };
  }

  const parsed: ExerciseParseResult | null = parseExerciseText(message);
  if (!parsed) {
    return {
      reply:
        'Exercise samajh nahi aaya. Try: "30 min walk ki" ya "5000 steps".',
    };
  }

  const burned = calculateExerciseCalories({
    activity: parsed.activity as ExerciseActivityId,
    intensity: "moderate",
    durationMinutes: parsed.durationMinutes,
    weightKg: profileRow.weight,
    steps: parsed.steps,
  });

  const date = getTodayDateString();
  await insertExerciseLogAsync(userId, {
    date,
    activity: parsed.activity.replace(/_/g, " "),
    duration: parsed.durationMinutes,
    caloriesBurned: burned,
  });

  const summary = await loadDashboard(userId, date);
  const netCalories = summary?.summary.netCalories ?? -burned;

  return {
    reply: formatExerciseLoggedMessage(
      getActivityLabel(parsed.activity as ExerciseActivityId).toLowerCase(),
      parsed.durationMinutes,
      burned,
      netCalories
    ),
  };
}

// ---------------------------------------------------------------------------
// Top-level router
// ---------------------------------------------------------------------------

export async function routeWhatsAppMessage(
  phone: string,
  message: string,
  conversation: FakeWhatsAppUser | null
): Promise<FlowResult> {
  const current =
    conversation ??
    (await upsertWhatsappUserAsync(phone, {
      state: "idle",
      last_message_at: new Date().toISOString(),
    }));

  if (current.state === "awaiting_mode" && current.user_id === null) {
    const result = await handleModeChoice(phone, message);
    if (result) return result;
  }

  if (current.state === "awaiting_family_code") {
    return handleFamilyCode(phone, message, current);
  }

  if (!current.user_id) {
    return handleWelcome(phone);
  }

  if (current.state === "caregiver_active") {
    const suggestion = await handleCaregiverSuggestion(message, current);
    if (suggestion) return suggestion;
  }

  const intent = detectIntent(message);

  switch (intent) {
    case "menu":
      return handleWelcome(phone);
    case "help":
      return { reply: UNKNOWN_COMMAND_MESSAGE };
    case "status":
      return handleStatus(current);
    case "family":
      await setWhatsappStateAsync(phone, "awaiting_family_code");
      return { reply: FAMILY_CODE_PROMPT };
    case "exercise":
      return handleExerciseLog(message, current);
    case "food":
    default:
      return handleFoodLog(message, current);
  }
}
