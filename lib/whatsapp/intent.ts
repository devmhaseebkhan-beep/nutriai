export type WhatsAppIntent =
  | "status"
  | "exercise"
  | "food"
  | "family"
  | "help"
  | "menu";

const STATUS_KEYWORDS = [
  "status",
  "aaj kaisa",
  "summary",
  "kitna",
  "kitne calories",
  "aaj kaise",
];

const EXERCISE_KEYWORDS = [
  "walk",
  "walking",
  "ran",
  "running",
  "run",
  "exercise",
  "jog",
  "cycl",
  "cycling",
  "swim",
  "swimming",
  "gym",
  "workout",
  "yoga",
  "ki walk",
  "walk ki",
  "min walk",
  "minutes walk",
  "min running",
];

const FAMILY_KEYWORDS = ["family", "ghar wale", "ghar walay", "wife", "husband"];

const HELP_KEYWORDS = ["help", "madad", "kya kar", "kya kar sakte", "?"];

const MENU_KEYWORDS = ["menu", "start", "shuru", "hi", "hello", "salam"];

function normalize(text: string): string {
  return text.toLowerCase().trim();
}

export function detectIntent(text: string): WhatsAppIntent {
  const normalized = normalize(text);

  if (MENU_KEYWORDS.some((keyword) => normalized === keyword)) {
    return "menu";
  }

  if (STATUS_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
    return "status";
  }

  if (FAMILY_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
    return "family";
  }

  if (HELP_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
    return "help";
  }

  if (EXERCISE_KEYWORDS.some((keyword) => normalized.includes(keyword))) {
    return "exercise";
  }

  return "food";
}

const DURATION_REGEX = /(\d+)\s*(?:min|minute|minutes|mins)?\s*(walk|walking|run|running|jog|gym|cycl|cycling|swim|swimming|workout|yoga)/i;
const WALK_REGEX = /(walk|walking|chalna|chali|chala)/i;
const RUN_REGEX = /(run|running|daur)/i;
const CYCLE_REGEX = /(cycl)/i;
const SWIM_REGEX = /(swim|tair)/i;
const GYM_REGEX = /(gym|workout)/i;
const STEPS_REGEX = /(\d{3,6})\s*steps?/i;

export interface ExerciseParseResult {
  activity:
    | "walking"
    | "running"
    | "cycling"
    | "swimming"
    | "gym"
    | "home_workout";
  durationMinutes: number;
  steps?: number;
}

export function parseExerciseText(text: string): ExerciseParseResult | null {
  const normalized = text.toLowerCase();

  let activity: ExerciseParseResult["activity"] | null = null;
  if (RUN_REGEX.test(normalized)) activity = "running";
  else if (CYCLE_REGEX.test(normalized)) activity = "cycling";
  else if (SWIM_REGEX.test(normalized)) activity = "swimming";
  else if (GYM_REGEX.test(normalized)) activity = "gym";
  else if (WALK_REGEX.test(normalized)) activity = "walking";

  if (!activity) return null;

  const durationMatch = DURATION_REGEX.exec(normalized);
  const explicitMinutes = /(\d+)\s*(?:min|minute|minutes|mins)/i.exec(normalized);
  const stepsMatch = STEPS_REGEX.exec(normalized);

  const durationMinutes = durationMatch
    ? Number(durationMatch[1])
    : explicitMinutes
      ? Number(explicitMinutes[1])
      : stepsMatch
        ? 0
        : 30;

  return {
    activity,
    durationMinutes,
    steps: stepsMatch ? Number(stepsMatch[1]) : undefined,
  };
}

const FAMILY_CODE_REGEX = /^\s*([A-Za-z][A-Za-z\s]{0,40}?)\s+(\d{6})\s*$/;

export function parseFamilyCodeMessage(
  text: string
): { name: string; code: string } | null {
  const match = FAMILY_CODE_REGEX.exec(text);
  if (!match) return null;
  return { name: match[1].trim(), code: match[2] };
}
