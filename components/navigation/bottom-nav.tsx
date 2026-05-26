"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Home,
  MessageCircle,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  labelEn: string;
  labelUr: string;
  icon: LucideIcon;
  isActive: (path: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    labelEn: "Home",
    labelUr: "ہوم",
    icon: Home,
    isActive: (path) => path === "/dashboard",
  },
  {
    href: "/dashboard?action=food",
    labelEn: "Food",
    labelUr: "کھانا",
    icon: Utensils,
    isActive: (path) => path.startsWith("/dashboard?action=food"),
  },
  {
    href: "/dashboard/exercise",
    labelEn: "Exercise",
    labelUr: "ورزش",
    icon: Activity,
    isActive: (path) => path.startsWith("/dashboard/exercise"),
  },
  {
    href: "/dashboard/coach",
    labelEn: "Coach",
    labelUr: "کوچ",
    icon: MessageCircle,
    isActive: (path) => path.startsWith("/dashboard/coach"),
  },
  {
    href: "/dashboard/profile",
    labelEn: "Progress",
    labelUr: "ترقی",
    icon: TrendingUp,
    isActive: (path) => path.startsWith("/dashboard/profile"),
  },
];

export function BottomNav() {
  const pathname = usePathname();
  const visible = Boolean(pathname?.startsWith("/dashboard"));

  useEffect(() => {
    if (typeof document === "undefined") return;
    const body = document.body;
    if (visible) {
      body.classList.add("has-bottom-nav");
    } else {
      body.classList.remove("has-bottom-nav");
    }
    return () => {
      body.classList.remove("has-bottom-nav");
    };
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-100 bg-white/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-md items-center justify-around px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.isActive(pathname);

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-[3rem] flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors",
                  active
                    ? "text-emerald-700"
                    : "text-muted-foreground hover:text-emerald-600"
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon
                  className={cn(
                    "size-5",
                    active ? "text-emerald-600" : "text-emerald-400"
                  )}
                />
                <span className="leading-none">{item.labelEn}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
