"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "nutriai_pwa_dismissed_at";
const DISMISS_DAYS = 7;

function recentlyDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(DISMISS_KEY);
    if (!stored) return false;
    const dismissedAt = Number(stored);
    if (!Number.isFinite(dismissedAt)) return false;
    const ageMs = Date.now() - dismissedAt;
    return ageMs < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function InstallPrompt() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (recentlyDismissed()) return;

    function onBeforeInstall(event: Event) {
      event.preventDefault();
      setPrompt(event as BeforeInstallPromptEvent);
      setVisible(true);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  function dismiss() {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  }

  async function handleInstall() {
    if (!prompt) return;
    await prompt.prompt();
    try {
      await prompt.userChoice;
    } catch {
      // ignore
    }
    dismiss();
  }

  if (!visible || !prompt) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-3 sm:bottom-6">
      <div className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-emerald-200 bg-white p-3 shadow-xl">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
          <Download className="size-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-emerald-900">
            Install NutriAI
          </p>
          <p className="text-xs text-muted-foreground">
            Apne phone par add karein — quick access milega.
          </p>
        </div>
        <button
          type="button"
          onClick={handleInstall}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          Install
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="text-muted-foreground hover:text-emerald-700"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
