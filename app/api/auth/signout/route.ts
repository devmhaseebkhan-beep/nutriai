import { redirect } from "next/navigation";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { createApiErrorResponse } from "@/lib/errors";

export async function POST() {
  try {
    if (useFakeDb()) {
      await clearSessionCookie();
      redirect("/auth/login");
    }

    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/auth/login");
  } catch (error) {
    return createApiErrorResponse(error);
  }
}

export async function GET() {
  const user = await getCurrentUser();
  return Response.json({ data: user });
}
