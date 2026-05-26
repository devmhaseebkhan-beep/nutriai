import type { NotificationPreferences } from "@/types";

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: true,
  silentMode: false,
  breakfastTime: "08:00",
  lunchTime: "13:00",
  dinnerTime: "19:00",
  waterIntervalHours: 3,
  weeklyReport: true,
  channels: {
    inApp: true,
    whatsapp: true,
  },
};

export function mergePreferences(
  partial: Partial<NotificationPreferences> | null | undefined
): NotificationPreferences {
  if (!partial) return { ...DEFAULT_NOTIFICATION_PREFERENCES };

  return {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...partial,
    channels: {
      ...DEFAULT_NOTIFICATION_PREFERENCES.channels,
      ...(partial.channels ?? {}),
    },
  };
}

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTime(value: string): boolean {
  return TIME_REGEX.test(value);
}

export function parseTimeToMinutes(value: string): number {
  if (!isValidTime(value)) return 0;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}
