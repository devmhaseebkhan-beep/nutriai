"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BellOff,
  Coffee,
  Droplets,
  Loader2,
  Moon,
  Save,
  Sun,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import type { NotificationPreferences } from "@/types";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  isValidTime,
} from "@/lib/notifications/preferences";
import { AppLogo } from "@/components/shared/app-logo";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface RowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  control: React.ReactNode;
}

function Row({ icon, title, description, control }: RowProps) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-emerald-100 bg-white p-4">
      <div className="flex flex-1 items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          {icon}
        </div>
        <div className="flex-1">
          <p className="font-medium text-emerald-900">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

export function NotificationSettingsClient() {
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications/preferences");
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Failed to load preferences");
      }
      setPrefs(result.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function update<K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K]
  ) {
    setPrefs((current) => ({ ...current, [key]: value }));
  }

  function updateChannel(
    key: keyof NotificationPreferences["channels"],
    value: boolean
  ) {
    setPrefs((current) => ({
      ...current,
      channels: { ...current.channels, [key]: value },
    }));
  }

  async function handleSave() {
    if (
      !isValidTime(prefs.breakfastTime) ||
      !isValidTime(prefs.lunchTime) ||
      !isValidTime(prefs.dinnerTime)
    ) {
      toast.error("Time format must be HH:MM (24-hour)");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Failed to save");
      }
      setPrefs(result.data);
      toast.success("Preferences saved (محفوظ ہو گیا)");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  const masterDisabled = !prefs.enabled || prefs.silentMode;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 to-background">
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <AppLogo href="/dashboard" />
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "border-emerald-200"
            )}
          >
            <ArrowLeft className="size-4" />
            Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 pb-24">
        <div>
          <h1 className="text-2xl font-bold text-emerald-900">
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground">
            Reminders & alerts (اطلاعات اور یاد دہانیاں)
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <>
            {/* Master controls */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  General (عمومی)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Row
                  icon={
                    prefs.enabled ? (
                      <Bell className="size-4" />
                    ) : (
                      <BellOff className="size-4" />
                    )
                  }
                  title="Notifications enabled"
                  description="Reminders on/off"
                  control={
                    <Switch
                      checked={prefs.enabled}
                      onCheckedChange={(v) => update("enabled", v)}
                      label="Enable notifications"
                    />
                  }
                />
                <Row
                  icon={<Moon className="size-4" />}
                  title="Silent mode"
                  description="Pause all reminders temporarily"
                  control={
                    <Switch
                      checked={prefs.silentMode}
                      onCheckedChange={(v) => update("silentMode", v)}
                      label="Silent mode"
                    />
                  }
                />
                <div className="rounded-xl border border-emerald-100 bg-white p-4">
                  <p className="mb-3 text-sm font-medium text-emerald-900">
                    Delivery channels
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">In-app</span>
                      <Switch
                        checked={prefs.channels.inApp}
                        onCheckedChange={(v) => updateChannel("inApp", v)}
                        label="In-app notifications"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">WhatsApp</span>
                      <Switch
                        checked={prefs.channels.whatsapp}
                        onCheckedChange={(v) => updateChannel("whatsapp", v)}
                        label="WhatsApp notifications"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Meal reminders */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  Meal Reminders (کھانے کی یاد دہانی)
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Sent only if meal not logged within ±30 min of scheduled time.
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <Row
                  icon={<Sun className="size-4" />}
                  title="Breakfast"
                  description="Default 8:00 AM"
                  control={
                    <Input
                      type="time"
                      value={prefs.breakfastTime}
                      onChange={(e) =>
                        update("breakfastTime", e.target.value)
                      }
                      disabled={masterDisabled}
                      className="w-28 border-emerald-200"
                    />
                  }
                />
                <Row
                  icon={<Utensils className="size-4" />}
                  title="Lunch"
                  description="Default 1:00 PM"
                  control={
                    <Input
                      type="time"
                      value={prefs.lunchTime}
                      onChange={(e) => update("lunchTime", e.target.value)}
                      disabled={masterDisabled}
                      className="w-28 border-emerald-200"
                    />
                  }
                />
                <Row
                  icon={<Coffee className="size-4" />}
                  title="Dinner"
                  description="Default 7:00 PM"
                  control={
                    <Input
                      type="time"
                      value={prefs.dinnerTime}
                      onChange={(e) => update("dinnerTime", e.target.value)}
                      disabled={masterDisabled}
                      className="w-28 border-emerald-200"
                    />
                  }
                />
              </CardContent>
            </Card>

            {/* Water + weekly */}
            <Card className="border-emerald-100 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-emerald-900">
                  Other Reminders (دیگر یاد دہانیاں)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Row
                  icon={<Droplets className="size-4" />}
                  title="Water reminder"
                  description="Every X hours (0 = off, waking hours 8am–10pm)"
                  control={
                    <Input
                      type="number"
                      min={0}
                      max={12}
                      value={prefs.waterIntervalHours}
                      onChange={(e) =>
                        update(
                          "waterIntervalHours",
                          Math.max(0, Math.min(12, Number(e.target.value) || 0))
                        )
                      }
                      disabled={masterDisabled}
                      className="w-20 text-center border-emerald-200"
                    />
                  }
                />
                <Row
                  icon={<Bell className="size-4" />}
                  title="Weekly report"
                  description="Sunday morning summary"
                  control={
                    <Switch
                      checked={prefs.weeklyReport}
                      onCheckedChange={(v) => update("weeklyReport", v)}
                      disabled={masterDisabled}
                      label="Weekly report"
                    />
                  }
                />
              </CardContent>
            </Card>

            <Button
              onClick={handleSave}
              disabled={saving}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  Save Preferences
                </>
              )}
            </Button>
          </>
        )}
      </main>
    </div>
  );
}
