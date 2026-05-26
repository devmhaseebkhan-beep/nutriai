import { NextResponse } from "next/server";
import { z } from "zod";
import { createApiErrorResponse } from "@/lib/errors";
import { setSessionCookie } from "@/lib/auth";
import { signInWithEmail } from "@/lib/db/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);
    const { user, token } = await signInWithEmail(parsed.email, parsed.password);

    await setSessionCookie(token);

    return NextResponse.json({
      data: { id: user.id, email: user.email },
    });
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
