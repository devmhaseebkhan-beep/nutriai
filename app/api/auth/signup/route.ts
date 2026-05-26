import { NextResponse } from "next/server";
import { z } from "zod";
import { createApiErrorResponse } from "@/lib/errors";
import { setSessionCookie } from "@/lib/auth";
import { signUpWithEmail } from "@/lib/db/auth";

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.parse(body);
    const { user, token } = await signUpWithEmail(parsed.email, parsed.password);

    await setSessionCookie(token);

    return NextResponse.json(
      { data: { id: user.id, email: user.email } },
      { status: 201 }
    );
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
