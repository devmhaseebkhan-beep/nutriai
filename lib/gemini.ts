import { GoogleGenerativeAI } from "@google/generative-ai";
import { AppError } from "@/lib/errors";
import { validateParseFoodResponse } from "@/lib/food/parse-validation";
import type { ParseFoodResponse } from "@/types";

let geminiClient: GoogleGenerativeAI | null = null;

function getGeminiClient(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new AppError(
      "Gemini API key is not configured",
      503,
      "GEMINI_NOT_CONFIGURED"
    );
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenerativeAI(apiKey);
  }

  return geminiClient;
}

const PAKISTANI_FOOD_PARSE_PROMPT = `You are a Pakistani nutrition expert. Parse the food items mentioned and return ONLY valid JSON (no markdown) with this structure:
{
  "items": [
    {
      "name": "string",
      "nameUrdu": "string",
      "quantity": "string",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "confidence": "high" | "medium" | "low"
    }
  ],
  "totalCalories": number,
  "totalProtein": number,
  "totalCarbs": number,
  "totalFat": number,
  "message": "string (friendly response in Hinglish)"
}

Use Pakistani portion sizes. 1 roti = 120 kcal, 1 pao = 4 rotis approximately, etc.
Always respond in valid JSON only.`;

export interface NutritionAnalysisRequest {
  foodDescription: string;
  locale?: string;
}

export interface NutritionAnalysisResult {
  items: Array<{
    name: string;
    quantity: number;
    unit: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }>;
  totalCalories: number;
  notes?: string;
}

export async function parsePakistaniFoodWithGemini(
  foodText: string
): Promise<ParseFoodResponse> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: "gemini-2.0-flash",
    systemInstruction: PAKISTANI_FOOD_PARSE_PROMPT,
  });

  const prompt = `Parse this meal: ${foodText}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new AppError("Failed to parse Gemini food response", 502, "GEMINI_PARSE_ERROR");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      throw new AppError(
        "Gemini returned invalid JSON",
        502,
        "GEMINI_INVALID_JSON"
      );
    }

    return validateParseFoodResponse(parsed);
  } catch (error) {
    if (error instanceof AppError) throw error;

    const message = error instanceof Error ? error.message : String(error);
    const isRateLimited =
      /429|quota|rate.?limit|resource.?exhausted/i.test(message);

    throw new AppError(
      isRateLimited ? "Gemini rate limit exceeded" : "Gemini food parsing failed",
      isRateLimited ? 429 : 502,
      isRateLimited ? "GEMINI_RATE_LIMITED" : "GEMINI_REQUEST_FAILED",
      message
    );
  }
}

export async function analyzeFoodWithGemini(
  request: NutritionAnalysisRequest
): Promise<NutritionAnalysisResult> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({ model: "gemini-2.0-flash" });

  const prompt = `
You are a nutrition assistant for Pakistani cuisine. Analyze the following meal description and return ONLY valid JSON with this shape:
{
  "items": [
    {
      "name": "string",
      "quantity": number,
      "unit": "g|ml|piece|cup|plate",
      "calories": number,
      "protein": number,
      "carbs": number,
      "fat": number
    }
  ],
  "totalCalories": number,
  "notes": "optional short note"
}

Meal description: ${request.foodDescription}
Locale: ${request.locale ?? "Pakistan"}
`.trim();

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new AppError("Failed to parse Gemini nutrition response", 502, "GEMINI_PARSE_ERROR");
    }

    const parsed = JSON.parse(jsonMatch[0]) as NutritionAnalysisResult;

    if (!Array.isArray(parsed.items) || typeof parsed.totalCalories !== "number") {
      throw new AppError("Invalid Gemini nutrition response format", 502, "GEMINI_INVALID_RESPONSE");
    }

    return parsed;
  } catch (error) {
    if (error instanceof AppError) throw error;

    throw new AppError(
      "Gemini food analysis failed",
      502,
      "GEMINI_REQUEST_FAILED",
      error instanceof Error ? error.message : error
    );
  }
}

export async function getNutritionAdvice(
  question: string,
  profileSummary?: string
): Promise<string> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({ model: "gemini-2.0-flash" });

  const prompt = `
You are NutriAI Pakistan, a culturally aware nutrition coach for Pakistani users.
Provide practical, concise advice. Prefer local foods and realistic habits.
${profileSummary ? `User profile: ${profileSummary}` : ""}

Question: ${question}
`.trim();

  try {
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    throw new AppError(
      "Gemini advice request failed",
      502,
      "GEMINI_REQUEST_FAILED",
      error instanceof Error ? error.message : error
    );
  }
}
