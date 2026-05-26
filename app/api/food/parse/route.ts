import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { AppError, createApiErrorResponse } from "@/lib/errors";
import { getCachedParseResult, setCachedParseResult } from "@/lib/food/parse-cache";
import { buildFallbackParseResponse } from "@/lib/food/parse-fallback";
import {
  checkGeminiRateLimit,
  recordGeminiRequest,
} from "@/lib/food/parse-rate-limit";
import {
  parseRequestSchema,
  sanitizeFoodInput,
  validateParseFoodResponse,
} from "@/lib/food/parse-validation";
import { parsePakistaniFoodWithGemini } from "@/lib/gemini";
import type { ParseFoodResponse } from "@/types";

export const runtime = "nodejs";

type ParseSource = "cache" | "gemini" | "fallback";

interface ParseMeta {
  source: ParseSource;
  cached: boolean;
  fallback: boolean;
}

function jsonResponse(
  data: ParseFoodResponse,
  meta: ParseMeta,
  status = 200
): NextResponse {
  return NextResponse.json({ data, meta }, { status });
}

async function parseWithGemini(text: string): Promise<ParseFoodResponse> {
  const rateLimit = checkGeminiRateLimit();

  if (!rateLimit.allowed) {
    throw new AppError(
      `Rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds}s.`,
      429,
      "GEMINI_RATE_LIMITED",
      { retryAfterSeconds: rateLimit.retryAfterSeconds }
    );
  }

  recordGeminiRequest();

  const raw = await parsePakistaniFoodWithGemini(text);
  return validateParseFoodResponse(raw);
}

function shouldUseFallback(error: unknown): boolean {
  if (!(error instanceof AppError)) return true;

  return [
    "GEMINI_NOT_CONFIGURED",
    "GEMINI_PARSE_ERROR",
    "GEMINI_INVALID_JSON",
    "GEMINI_INVALID_RESPONSE",
    "GEMINI_REQUEST_FAILED",
    "GEMINI_RATE_LIMITED",
  ].includes(error.code ?? "");
}

export async function POST(request: Request) {
  try {
    await requireAuthUser();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { text: rawText } = parseRequestSchema.parse(body);
    const text = sanitizeFoodInput(rawText);

    if (!text) {
      return NextResponse.json(
        { error: "Food description is required after sanitization" },
        { status: 400 }
      );
    }

    // 1. Cache hit — skip Gemini entirely
    const cached = getCachedParseResult(text);
    if (cached) {
      return jsonResponse(validateParseFoodResponse(cached), {
        source: "cache",
        cached: true,
        fallback: false,
      });
    }

    // 2. Call Gemini with rate limiting + validation
    try {
      const data = await parseWithGemini(text);
      setCachedParseResult(text, data);

      return jsonResponse(data, {
        source: "gemini",
        cached: false,
        fallback: false,
      });
    } catch (error) {
      // 3. Fallback when Gemini fails (invalid JSON, outage, rate limit, no API key)
      if (!shouldUseFallback(error)) {
        throw error;
      }

      const fallback = validateParseFoodResponse(buildFallbackParseResponse(text));

      return jsonResponse(fallback, {
        source: "fallback",
        cached: false,
        fallback: true,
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
