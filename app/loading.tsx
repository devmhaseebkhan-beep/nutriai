import { Loader2 } from "lucide-react";

export default function RootLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50/80 to-background">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="size-10 animate-spin text-emerald-600" />
        <p className="text-sm text-muted-foreground">Loading NutriAI...</p>
      </div>
    </div>
  );
}
