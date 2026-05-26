import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { getProfileByUserId } from "@/lib/db/repositories";
import { ProfileClient } from "@/components/gamification/profile-client";

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  let name: string | undefined;
  let onboardingCompleted = false;

  if (useFakeDb()) {
    const row = getProfileByUserId(user.id);
    name = row?.name ?? undefined;
    onboardingCompleted = Boolean(row?.onboarding_completed);
  } else {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("name, onboarding_completed")
      .eq("user_id", user.id)
      .maybeSingle();
    name = data?.name ?? undefined;
    onboardingCompleted = Boolean(data?.onboarding_completed);
  }

  if (!onboardingCompleted) {
    redirect("/onboarding");
  }

  return <ProfileClient userName={name} />;
}
