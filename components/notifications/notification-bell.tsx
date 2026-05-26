"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Settings } from "lucide-react";
import type { NotificationEntry } from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationEntry[]>([]);
  const [unread, setUnread] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications?limit=15");
      if (!response.ok) return;
      const result = await response.json();
      setItems(result.data.items ?? []);
      setUnread(result.data.unread ?? 0);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 60_000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function onClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      setUnread(0);
      setItems((current) => current.map((entry) => ({ ...entry, read: true })));
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="relative border-emerald-200"
        onClick={handleToggle}
        aria-label="Notifications"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-emerald-100 px-4 py-2">
            <p className="text-sm font-semibold text-emerald-900">Notifications</p>
            <Link
              href="/dashboard/settings/notifications"
              className="text-xs text-emerald-600 hover:underline"
              onClick={() => setOpen(false)}
            >
              <Settings className="inline size-3" /> Settings
            </Link>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No notifications yet
              </p>
            ) : (
              <ul className="divide-y divide-emerald-50">
                {items.map((entry) => (
                  <li
                    key={entry.id}
                    className={cn(
                      "px-4 py-3 text-sm",
                      !entry.read && "bg-emerald-50/50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-emerald-900">{entry.title}</p>
                      <span className="text-[10px] uppercase text-emerald-500">
                        {entry.channel === "whatsapp" ? "WA" : "App"}
                      </span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">
                      {entry.body}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {formatRelativeTime(entry.sentAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
