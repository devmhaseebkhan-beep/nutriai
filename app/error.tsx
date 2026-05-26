"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RootError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("Root error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-red-50/40 to-background p-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-red-100 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50">
          <AlertTriangle className="size-7 text-red-500" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-emerald-900">
            Something went wrong
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kuch ghalat ho gaya — please try again.
          </p>
        </div>

        {process.env.NODE_ENV === "development" && (
          <pre className="overflow-auto rounded-lg bg-red-50 p-3 text-left text-xs text-red-700">
            {error.message}
            {error.digest ? `\n\nDigest: ${error.digest}` : ""}
          </pre>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            onClick={() => reset()}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <RotateCcw className="size-4" />
            Try again
          </Button>
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "border-emerald-200"
            )}
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
