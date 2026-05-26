import type { DashboardSummary, UserProfile } from "@/types";

export const WELCOME_MESSAGE =
  "Assalamualaikum! Main NutriAI hoon \uD83E\uDD57\n\n" +
  "Kya aap apne liye track karna chahte hain ya kisi aur ke liye?\n" +
  "1\uFE0F\u20E3 Apne liye\n" +
  "2\uFE0F\u20E3 Kisi family member ke liye\n\n" +
  "Reply with 1 or 2.";

export const FAMILY_CODE_PROMPT =
  "Family member ka naam aur unka NutriAI code (6 digits) bhejein. Example: " +
  "*Haseeb 123456*";

export const UNKNOWN_COMMAND_MESSAGE =
  "Sorry, samajh nahi aaya \uD83D\uDE05\n\n" +
  "Aap ye keh sakte hain:\n" +
  "\u2022 \"2 roti aur daal khaya\" — kha\u0101na log karne ke liye\n" +
  "\u2022 \"30 min walk ki\" — exercise log karne ke liye\n" +
  "\u2022 \"status\" — aaj ka summary dekhne ke liye\n" +
  "\u2022 \"family\" — family member add karne ke liye";

export const REGISTRATION_HINT =
  "Aap abhi tak register nahi hain. Apna NutriAI code (web app par profile mein milta hai) bhejein, " +
  "ya WhatsApp number app mein add karein.";

export function formatStatusMessage(
  profile: UserProfile,
  summary: DashboardSummary
): string {
  const remaining = Math.max(
    0,
    summary.caloriesTarget - (summary.caloriesConsumed - summary.caloriesBurned)
  );
  const name = profile.name ?? "aap";

  return (
    `\uD83D\uDCCA *${name.toUpperCase()} - Aaj ka summary*\n\n` +
    `\u{1F525} Consumed: ${summary.caloriesConsumed} / ${summary.caloriesTarget} kcal\n` +
    `\u{1F3C3} Burned: ${summary.caloriesBurned} kcal\n` +
    `\u2696\uFE0F Net: ${summary.netCalories} kcal\n` +
    `\u{1F4A7} Water: ${summary.waterGlasses}/${summary.waterTarget} glasses\n` +
    `\u{1F374} Macros: P ${summary.macrosConsumed.protein}g / C ${summary.macrosConsumed.carbs}g / F ${summary.macrosConsumed.fat}g\n\n` +
    `\u{1F4A1} Abhi *${remaining} kcal* bacha hai.`
  );
}

export function formatFoodLoggedMessage(
  itemSummary: string,
  caloriesLogged: number,
  totalToday: number,
  target: number
): string {
  const remaining = Math.max(0, target - totalToday);
  return (
    `\u2705 Logged: ${itemSummary}\n` +
    `\u{1F525} Calories: ~${caloriesLogged} kcal\n` +
    `\u{1F4CA} Aaj ka total: ${totalToday}/${target} kcal\n` +
    `\u{1F4A1} Abhi ${remaining} kcal bacha hai.`
  );
}

export function formatExerciseLoggedMessage(
  activity: string,
  durationMinutes: number,
  burned: number,
  netCalories: number
): string {
  return (
    `\u2705 ${durationMinutes} min ${activity} logged\n` +
    `\u{1F525} ~${burned} kcal burn\n` +
    `\u{1F4CA} Net calories: ${netCalories} kcal`
  );
}

export function formatMorningReminder(profile: UserProfile, target: number): string {
  const name = profile.name ?? "";
  return (
    `\u{1F305} Subah Bakhair${name ? `, ${name}` : ""}!\n\n` +
    `Aaj ka target: *${target} kcal*\n` +
    `\u{1F4AA} Pani 8 glass, healthy choices, aur thodi walk!\n\n` +
    `Kuch khaaya? Just message kar dein — main log kar dunga.`
  );
}

export function formatEveningReminder(
  profile: UserProfile,
  summary: DashboardSummary
): string {
  const remaining = Math.max(
    0,
    summary.caloriesTarget - (summary.caloriesConsumed - summary.caloriesBurned)
  );
  return (
    `\u{1F37D}\uFE0F Dinner reminder\n\n` +
    `Aaj ${summary.caloriesConsumed} kcal consumed, ${summary.caloriesBurned} kcal burned.\n` +
    `Abhi *${remaining} kcal* bacha hai dinner ke liye.\n\n` +
    `Tip: Halki daal-roti + salad — perfect choice!`
  );
}

export function formatCaregiverSuggestion(
  targetName: string,
  remaining: number
): string {
  if (remaining <= 0) {
    return (
      `\u{1F537} ${targetName} ka aaj ka target poora ho chuka hai.\n\n` +
      `Aaj light snacks: ek apple ya 1 katori dahi (~100 kcal).`
    );
  }

  if (remaining < 300) {
    return (
      `\u{1F37D}\uFE0F ${targetName} ke paas abhi ${remaining} kcal bacha hai.\n\n` +
      `Suggestion: 1 katori daal + 1 roti (~300 kcal) — slightly over but balanced.\n` +
      `Light option: 1 boiled egg + 1 katori sabzi (~200 kcal).`
    );
  }

  if (remaining < 600) {
    return (
      `\u{1F37D}\uFE0F ${targetName} ke liye lunch suggestion (${remaining} kcal bacha hai):\n\n` +
      `*Daal Chawal Combo*\n` +
      `\u2022 1 katori daal mash\n` +
      `\u2022 1 chhoti plate rice\n` +
      `\u2022 1 katori salad + 1 katori dahi\n` +
      `\u2248 ${Math.min(remaining, 480)} kcal · protein-rich`
    );
  }

  return (
    `\u{1F37D}\uFE0F ${targetName} ke liye full lunch suggestion (${remaining} kcal available):\n\n` +
    `*Chicken Karahi with Roti*\n` +
    `\u2022 Chicken karahi 1 serving (~340 kcal)\n` +
    `\u2022 2 roti (~240 kcal)\n` +
    `\u2022 Salad (~30 kcal)\n` +
    `\u2248 610 kcal · protein 30g\n\n` +
    `*Recipe quick tip:* Onion + tomato bhonein, chicken add karein, " +
    "namak/mirch/haldi, 15 min cook karein.`
  );
}
