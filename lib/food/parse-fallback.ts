import { PAKISTANI_FOODS } from "@/lib/food/pakistani-foods";
import type { ParseFoodResponse, ParsedFoodItem } from "@/types";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,،.+&/\-]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function findFoodMatches(text: string): ParsedFoodItem[] {
  const normalized = text.toLowerCase();
  const tokens = new Set(tokenize(text));
  const matched: ParsedFoodItem[] = [];
  const seen = new Set<string>();

  for (const food of PAKISTANI_FOODS) {
    const candidates = [
      food.id.replace(/-/g, " "),
      food.name.toLowerCase(),
      food.nameUrdu,
      ...food.name.toLowerCase().split(/\s+/),
    ];

    const isMatch = candidates.some((candidate) => {
      if (!candidate || candidate.length < 2) return false;
      if (normalized.includes(candidate)) return true;
      return tokens.has(candidate);
    });

    if (isMatch && !seen.has(food.id)) {
      seen.add(food.id);
      matched.push({
        name: food.name,
        nameUrdu: food.nameUrdu,
        quantity: `${food.defaultQty} ${food.unit}`,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        confidence: "low",
      });
    }
  }

  return matched.slice(0, 10);
}

function estimateGenericItem(text: string): ParsedFoodItem {
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const estimatedCalories = Math.min(1200, Math.max(200, wordCount * 120));

  return {
    name: text.slice(0, 120),
    nameUrdu: "",
    quantity: "1 serving",
    calories: estimatedCalories,
    protein: Math.round((estimatedCalories * 0.25) / 4),
    carbs: Math.round((estimatedCalories * 0.5) / 4),
    fat: Math.round((estimatedCalories * 0.25) / 9),
    confidence: "low",
  };
}

export function buildFallbackParseResponse(text: string): ParseFoodResponse {
  const items = findFoodMatches(text);
  const resolvedItems = items.length > 0 ? items : [estimateGenericItem(text)];

  const totals = resolvedItems.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    items: resolvedItems,
    totalCalories: totals.calories,
    totalProtein: totals.protein,
    totalCarbs: totals.carbs,
    totalFat: totals.fat,
    message:
      items.length > 0
        ? "AI unavailable tha, lekin maine local database se match kar liya. Quantities check kar ke confirm karein."
        : "AI unavailable tha — yeh rough estimate hai. Apni quantities manually adjust karein.",
  };
}
