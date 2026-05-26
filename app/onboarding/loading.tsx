import { Loader2 } from "lucide-react";

export default function OnboardingLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50/80 to-background">
      <div className="flex flex-col items-center gap-2">
        <Loader2 className="size-8 animate-spin text-emerald-600" />
        <p className="text-sm text-muted-foreground">Preparing onboarding...</p>
      </div>
    </div>
  );
}
