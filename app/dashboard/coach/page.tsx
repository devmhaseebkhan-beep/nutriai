import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { CoachClient } from "@/components/coach/coach-client";

export const metadata: Metadata = {
  title: "Coach",
  description:
    "Bilingual AI nutrition coach for Pakistani users — meal advice, exercise tips, and Q&A.",
};

export default async function CoachPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  return <CoachClient />;
}
