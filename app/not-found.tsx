import Link from "next/link";
import { Leaf, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-emerald-50/80 to-background p-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
        <Search className="size-8" />
      </div>
      <h1 className="mt-6 text-6xl font-bold text-emerald-900">404</h1>
      <p className="mt-2 text-lg text-emerald-800">Page not found</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Yeh page exist nahi karta. Maybe dashboard se start karein.
      </p>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link
          href="/"
          className={cn(buttonVariants(), "bg-emerald-600 hover:bg-emerald-700")}
        >
          <Leaf className="size-4" />
          Go to NutriAI home
        </Link>
        <Link
          href="/dashboard"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "border-emerald-200"
          )}
        >
          Open dashboard
        </Link>
      </div>
    </div>
  );
}
