import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { useFakeDb } from "@/lib/db/config";
import { getProfileByUserId } from "@/lib/db/repositories";
import { NotificationSettingsClient } from "@/components/notifications/notification-settings-client";

export default async function NotificationSettingsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  let onboardingCompleted = false;

  if (useFakeDb()) {
    const row = getProfileByUserId(user.id);
    onboardingCompleted = Boolean(row?.onboarding_completed);
  } else {
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("user_id", user.id)
      .maybeSingle();
    onboardingCompleted = Boolean(data?.onboarding_completed);
  }

  if (!onboardingCompleted) {
    redirect("/onboarding");
  }

  return <NotificationSettingsClient />;
}
