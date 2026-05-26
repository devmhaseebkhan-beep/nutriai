import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { getProfileByUserIdAsync } from "@/lib/db/repositories-async";
import { createApiErrorResponse } from "@/lib/errors";
import { getNutritionAdvice } from "@/lib/gemini";
import { mapProfileRow } from "@/types/database";

const askSchema = z.object({
  question: z.string().min(2).max(500),
});

async function summarizeProfile(userId: string): Promise<string | undefined> {
  const row = await getProfileByUserIdAsync(userId);
  if (!row) return undefined;
  const profile = mapProfileRow(row);
  return [
    `Age ${profile.age}`,
    `Gender ${profile.gender}`,
    `Weight ${profile.weight}kg`,
    `Goal ${profile.goal}`,
    profile.targetCalories ? `Target ${profile.targetCalories} kcal` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthUser();
    const body = await request.json();
    const { question } = askSchema.parse(body);

    const summary = await summarizeProfile(user.id);

    try {
      const answer = await getNutritionAdvice(question, summary);
      return NextResponse.json({ data: { answer, source: "gemini" } });
    } catch {
      return NextResponse.json({
        data: {
          answer:
            "AI coach abhi available nahi hai. Local tips:\n\n" +
            "• Plate ka aadha hissa sabzi/salad rakhein\n" +
            "• Roti 1-2 se zyada na khaayein\n" +
            "• Pani 8 glass roz\n" +
            "• Subah 20 min walk\n" +
            "• Refined sugar minimize karein",
          source: "fallback",
        },
      });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 400 }
      );
    }
    return createApiErrorResponse(error);
  }
}
