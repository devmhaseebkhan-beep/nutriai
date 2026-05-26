"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-amber-100">
        <AlertCircle className="size-6 text-amber-600" />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-emerald-900">
          Dashboard load nahi ho saka
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Network issue ya server error ho sakta hai.
        </p>
      </div>

      <div className="flex gap-2">
        <Button onClick={() => reset()} className="bg-emerald-600 hover:bg-emerald-700">
          <RotateCcw className="size-4" />
          Retry
        </Button>
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "border-emerald-200"
          )}
        >
          Home
        </Link>
      </div>
    </div>
  );
}
