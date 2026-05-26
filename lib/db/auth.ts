import { cookies } from "next/headers";
import { AppError } from "@/lib/errors";
import { SESSION_COOKIE } from "@/lib/db/config";
import {
  createFakeUser,
  findUserByEmail,
  findUserById,
  verifyUserPassword,
} from "@/lib/db/repositories";
import { createSessionToken, verifySessionToken } from "@/lib/db/session";

export interface AuthUser {
  id: string;
  email: string;
}

export async function getSessionFromCookies(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = findUserById(payload.userId);
  if (!user) return null;

  return { id: user.id, email: user.email };
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  const existing = findUserByEmail(email);
  if (existing) {
    throw new AppError("User already exists", 409, "USER_EXISTS");
  }

  const user = createFakeUser(email, password);
  return {
    user: { id: user.id, email: user.email },
    token: await createSessionToken({ userId: user.id, email: user.email }),
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: AuthUser; token: string }> {
  const user = findUserByEmail(email);
  if (!user || !verifyUserPassword(user, password)) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  return {
    user: { id: user.id, email: user.email },
    token: await createSessionToken({ userId: user.id, email: user.email }),
  };
}
