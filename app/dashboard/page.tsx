import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { getProfileByUserId } from "@/lib/db/repositories";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  let profileRow;

  if (useFakeDb()) {
    profileRow = getProfileByUserId(user.id);
  } else {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("name, onboarding_completed")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    profileRow = data;
  }

  if (!profileRow || !profileRow.onboarding_completed) {
    redirect("/onboarding");
  }

  return <DashboardClient userName={profileRow.name ?? undefined} />;
}
