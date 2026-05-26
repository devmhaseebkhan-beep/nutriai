import type { Macros } from "@/types";
import { cn } from "@/lib/utils";

interface MacroBarsProps {
  consumed: Macros;
  target: Macros;
}

const MACRO_CONFIG = [
  { key: "protein" as const, label: "Protein", labelUr: "پروٹین", color: "bg-emerald-500" },
  { key: "carbs" as const, label: "Carbs", labelUr: "کاربز", color: "bg-teal-500" },
  { key: "fat" as const, label: "Fat", labelUr: "چکنائی", color: "bg-lime-500" },
];

export function MacroBars({ consumed, target }: MacroBarsProps) {
  return (
    <div className="space-y-4">
      {MACRO_CONFIG.map((macro) => {
        const current = consumed[macro.key];
        const goal = target[macro.key];
        const pct = goal > 0 ? Math.min((current / goal) * 100, 100) : 0;

        return (
          <div key={macro.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                {macro.label}{" "}
                <span className="text-muted-foreground">({macro.labelUr})</span>
              </span>
              <span className="text-muted-foreground">
                {Math.round(current)}g / {Math.round(goal)}g
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-emerald-50">
              <div
                className={cn("h-full rounded-full transition-all duration-500", macro.color)}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
