import { z } from "zod";
import type { ParseFoodResponse } from "@/types";

const MAX_FOOD_TEXT_LENGTH = 1000;

const controlCharsRegex = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const htmlTagRegex = /<[^>]*>/g;

export function sanitizeFoodInput(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(controlCharsRegex, "")
    .replace(htmlTagRegex, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_FOOD_TEXT_LENGTH);
}

export const parseRequestSchema = z.object({
  text: z.string().min(1).max(MAX_FOOD_TEXT_LENGTH),
});

export const parsedFoodItemSchema = z.object({
  name: z.string().min(1).max(200),
  nameUrdu: z.preprocess(
    (value) => (value == null ? "" : String(value)),
    z.string().max(200)
  ),
  quantity: z.preprocess(
    (value) => (value == null ? "1 serving" : String(value)),
    z.string().min(1).max(100)
  ),
  calories: z.coerce.number().finite().min(0).max(10_000),
  protein: z.coerce.number().finite().min(0).max(2_000),
  carbs: z.coerce.number().finite().min(0).max(2_000),
  fat: z.coerce.number().finite().min(0).max(2_000),
  confidence: z.preprocess(
    (value) => (typeof value === "string" ? value.toLowerCase() : value),
    z.enum(["high", "medium", "low"])
  ),
});

export const parseFoodResponseSchema = z.object({
  items: z.array(parsedFoodItemSchema).min(1).max(30),
  totalCalories: z.coerce.number().finite().min(0).optional(),
  totalProtein: z.coerce.number().finite().min(0).optional(),
  totalCarbs: z.coerce.number().finite().min(0).optional(),
  totalFat: z.coerce.number().finite().min(0).optional(),
  message: z.string().min(1).max(2_000),
});

export function validateParseFoodResponse(raw: unknown): ParseFoodResponse {
  const parsed = parseFoodResponseSchema.parse(raw);

  const totals = parsed.items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return {
    items: parsed.items.map((item) => ({
      ...item,
      name: item.name.trim(),
      nameUrdu: item.nameUrdu.trim(),
      quantity: item.quantity.trim(),
      calories: Math.round(item.calories),
      protein: Math.round(item.protein),
      carbs: Math.round(item.carbs),
      fat: Math.round(item.fat),
    })),
    totalCalories: Math.round(parsed.totalCalories ?? totals.calories),
    totalProtein: Math.round(parsed.totalProtein ?? totals.protein),
    totalCarbs: Math.round(parsed.totalCarbs ?? totals.carbs),
    totalFat: Math.round(parsed.totalFat ?? totals.fat),
    message: parsed.message.trim(),
  };
}

export function normalizeCacheKey(text: string): string {
  return sanitizeFoodInput(text).toLowerCase();
}
