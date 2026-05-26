import type { DashboardSummary, NotificationKind, UserProfile } from "@/types";

export interface NotificationTemplate {
  kind: NotificationKind;
  title: string;
  body: string;
}

const SUN_EMOJI = "\u2600\uFE0F";
const WAVE_EMOJI = "\u{1F30A}";
const RUNNER_EMOJI = "\u{1F6B6}";
const DROPLET_EMOJI = "\u{1F4A7}";
const CHART_EMOJI = "\u{1F4CA}";
const TARGET_EMOJI = "\u{1F3AF}";

export function breakfastReminder(): NotificationTemplate {
  return {
    kind: "breakfast_reminder",
    title: "Nashta time!",
    body: `Breakfast log nahi kiya abhi tak ${SUN_EMOJI}\nKuch healthy kha lein — paratha + anda ya 1 bowl oats.`,
  };
}

export function lunchReminder(): NotificationTemplate {
  return {
    kind: "lunch_reminder",
    title: "Lunch reminder",
    body: "Dopahar ka khaana log karna na bhoolein. Daal chawal ya 2 roti + sabzi achi choice hai.",
  };
}

export function dinnerReminder(): NotificationTemplate {
  return {
    kind: "dinner_reminder",
    title: "Dinner reminder",
    body: "Raat ka khaana log karein. Halki daal-roti ya grilled chicken + salad recommended.",
  };
}

export function waterReminder(): NotificationTemplate {
  return {
    kind: "water_reminder",
    title: "Pani pee lein",
    body: `Paani pine ka waqt! ${DROPLET_EMOJI} Ek glass abhi pee lein.`,
  };
}

export function nearTargetReminder(remaining: number): NotificationTemplate {
  return {
    kind: "near_target",
    title: "Target ke qareeb",
    body:
      `${TARGET_EMOJI} Aap daily target ke qareeb hain — abhi ${remaining} kcal bacha hai.\n` +
      `Light dinner choose karein.`,
  };
}

export function exerciseMissedReminder(daysMissed: number): NotificationTemplate {
  const msg =
    daysMissed >= 2
      ? `${daysMissed} din se exercise miss ki, aaj 20 min chalein? ${RUNNER_EMOJI}`
      : `Kal exercise nahi ki — aaj 15-20 min walk se start karein! ${RUNNER_EMOJI}`;

  return {
    kind: "exercise_missed",
    title: "Exercise reminder",
    body: msg,
  };
}

export function weeklyReportReminder(
  profile: UserProfile,
  weeklyAvgCalories: number,
  exerciseMinutes: number
): NotificationTemplate {
  const name = profile.name ?? "aap";
  return {
    kind: "weekly_report",
    title: "Weekly report ready",
    body:
      `${CHART_EMOJI} Hafte ka summary ${name} ke liye:\n` +
      `\u2022 Average ${weeklyAvgCalories} kcal/day\n` +
      `\u2022 Exercise total ${exerciseMinutes} min\n` +
      `\u2022 Target: ${profile.targetCalories ?? "n/a"} kcal/day\n\n` +
      `Detailed report dashboard par dekhein.`,
  };
}

export function dashboardSummaryNote(summary: DashboardSummary): string {
  return (
    `Aaj ka summary: ${summary.caloriesConsumed}/${summary.caloriesTarget} kcal, ` +
    `${summary.caloriesBurned} burned, ${summary.waterGlasses}/${summary.waterTarget} glasses.`
  );
}
