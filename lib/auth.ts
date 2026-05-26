import { cookies } from "next/headers";
import { AppError } from "@/lib/errors";
import { useFakeDb } from "@/lib/db/config";
import { getSessionFromCookies } from "@/lib/db/auth";

export interface AuthenticatedUser {
  id: string;
  email: string;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  if (!useFakeDb()) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? { id: user.id, email: user.email ?? "" } : null;
  }

  return getSessionFromCookies();
}

export async function requireAuthUser() {
  if (!useFakeDb()) {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      throw new AppError(error.message, 401, "AUTH_ERROR");
    }

    if (!user) {
      throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    }

    return { user, supabase };
  }

  const user = await getSessionFromCookies();
  if (!user) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }

  return { user };
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete("nutriai_session");
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set("nutriai_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}
