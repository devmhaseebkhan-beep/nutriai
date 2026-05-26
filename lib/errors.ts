import type { ApiErrorResponse } from "@/types";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code?: string,
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return fallback;
}

export function toApiErrorResponse(error: unknown): ApiErrorResponse {
  if (error instanceof AppError) {
    return {
      error: error.message,
      code: error.code,
      details: error.details,
    };
  }

  if (error instanceof Error) {
    return { error: error.message };
  }

  return { error: "An unexpected error occurred" };
}

export function createApiErrorResponse(
  error: unknown,
  statusCode = 500
): Response {
  const body = toApiErrorResponse(error);
  const resolvedStatus = isAppError(error) ? error.statusCode : statusCode;

  return Response.json(body, { status: resolvedStatus });
}

export async function safeAsync<T>(
  fn: () => Promise<T>,
  fallbackMessage = "Operation failed"
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isAppError(error)) throw error;
    throw new AppError(getErrorMessage(error, fallbackMessage));
  }
}
