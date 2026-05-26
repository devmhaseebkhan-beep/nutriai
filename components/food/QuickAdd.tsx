"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Minus, Plus, Search, Utensils, X } from "lucide-react";
import { toast } from "sonner";
import type { FoodItem, MealType } from "@/types";
import {
  FOOD_CATEGORIES,
  PAKISTANI_FOODS,
  type FoodCategory,
  type QuickFoodItem,
} from "@/lib/food/pakistani-foods";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const MEALS: Array<{ key: MealType; labelEn: string; labelUr: string }> = [
  { key: "breakfast", labelEn: "Breakfast", labelUr: "ناشتہ" },
  { key: "lunch", labelEn: "Lunch", labelUr: "دوپہر کا کھانا" },
  { key: "dinner", labelEn: "Dinner", labelUr: "رات کا کھانا" },
  { key: "snacks", labelEn: "Snacks", labelUr: "سنیکس" },
];

interface QuickAddProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  meal: MealType;
  date: string;
}

function scaledNutrition(item: QuickFoodItem, servings: number) {
  return {
    calories: Math.round(item.calories * servings),
    protein: Math.round(item.protein * servings),
    carbs: Math.round(item.carbs * servings),
    fat: Math.round(item.fat * servings),
    quantity: item.defaultQty * servings,
  };
}

function toFoodLogItem(item: QuickFoodItem, servings: number, meal: MealType): FoodItem {
  const scaled = scaledNutrition(item, servings);
  return {
    name: item.nameUrdu ? `${item.name} (${item.nameUrdu})` : item.name,
    quantity: scaled.quantity,
    unit: item.unit,
    calories: scaled.calories,
    protein: scaled.protein,
    carbs: scaled.carbs,
    fat: scaled.fat,
    meal,
  };
}

export function QuickAdd({
  open,
  onClose,
  onSaved,
  meal: initialMeal,
  date,
}: QuickAddProps) {
  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [category, setCategory] = useState<FoodCategory>("breads");
  const [search, setSearch] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setMeal(initialMeal);
      setCategory("breads");
      setSearch("");
      setQuantities({});
    }
  }, [open, initialMeal]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return PAKISTANI_FOODS.filter((item) => {
      const matchesCategory = !query && item.category === category;
      const matchesSearch =
        query.length > 0 &&
        (item.name.toLowerCase().includes(query) ||
          item.nameUrdu.includes(query) ||
          item.category.includes(query));
      return query ? matchesSearch : matchesCategory;
    });
  }, [category, search]);

  const selectedEntries = useMemo(() => {
    return Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = PAKISTANI_FOODS.find((food) => food.id === id);
        return item ? { item, qty } : null;
      })
      .filter((entry): entry is { item: QuickFoodItem; qty: number } => entry !== null);
  }, [quantities]);

  const totals = useMemo(() => {
    return selectedEntries.reduce(
      (acc, { item, qty }) => {
        const scaled = scaledNutrition(item, qty);
        return {
          calories: acc.calories + scaled.calories,
          protein: acc.protein + scaled.protein,
          carbs: acc.carbs + scaled.carbs,
          fat: acc.fat + scaled.fat,
          count: acc.count + 1,
        };
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 }
    );
  }, [selectedEntries]);

  if (!open) return null;

  function adjustQuantity(id: string, delta: number) {
    setQuantities((current) => {
      const next = Math.max(0, (current[id] ?? 0) + delta);
      if (next === 0) {
        const { [id]: _, ...rest } = current;
        return rest;
      }
      return { ...current, [id]: next };
    });
  }

  async function handleAddToLog() {
    if (selectedEntries.length === 0) {
      toast.error("Please select at least one item");
      return;
    }

    setIsSaving(true);
    try {
      const items = selectedEntries.map(({ item, qty }) =>
        toFoodLogItem(item, qty, meal)
      );

      const response = await fetch("/api/food-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, items, append: true }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Failed to save food log");
      }

      toast.success("Food added to log! (کھانا محفوظ ہو گیا)");
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save food");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div className="flex h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[85vh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-600 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Utensils className="size-5" />
            <div>
              <p className="font-semibold">Quick Add Food</p>
              <p className="text-xs text-emerald-100">فوری کھانا شامل کریں</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X className="size-5" />
          </button>
        </div>

        {/* Meal selector */}
        <div className="border-b border-emerald-50 px-4 py-2">
          <Label className="mb-1 block text-xs text-muted-foreground">
            Meal (وقت)
          </Label>
          <select
            className="flex h-9 w-full rounded-lg border border-emerald-200 px-3 text-sm"
            value={meal}
            onChange={(e) => setMeal(e.target.value as MealType)}
          >
            {MEALS.map((mealOption) => (
              <option key={mealOption.key} value={mealOption.key}>
                {mealOption.labelEn} / {mealOption.labelUr}
              </option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="border-b border-emerald-50 px-4 py-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search food... (کھانا تلاش کریں)"
              className="border-emerald-200 pl-9"
            />
          </div>
        </div>

        {/* Category tabs */}
        {!search.trim() && (
          <div className="flex gap-1 overflow-x-auto border-b border-emerald-50 px-3 py-2">
            {FOOD_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  category === cat.key
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                )}
              >
                {cat.labelEn}
              </button>
            ))}
          </div>
        )}

        {/* Food list */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {filteredItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No items found (کوئی آئٹم نہیں ملی)
            </p>
          ) : (
            <ul className="space-y-2">
              {filteredItems.map((item) => {
                const qty = quantities[item.id] ?? 0;
                const scaled = qty > 0 ? scaledNutrition(item, qty) : null;

                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 transition-colors",
                      qty > 0
                        ? "border-emerald-300 bg-emerald-50/60"
                        : "border-emerald-100 bg-white"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-emerald-900">{item.name}</p>
                      <p className="text-sm text-muted-foreground">{item.nameUrdu}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.defaultQty} {item.unit} · {item.calories} kcal
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {scaled && (
                        <span className="text-sm font-semibold text-emerald-700">
                          {scaled.calories}
                        </span>
                      )}
                      <div className="flex items-center rounded-lg border border-emerald-200 bg-white">
                        <button
                          type="button"
                          onClick={() => adjustQuantity(item.id, -1)}
                          disabled={qty === 0}
                          className="flex size-8 items-center justify-center text-emerald-700 disabled:opacity-30"
                          aria-label={`Decrease ${item.name}`}
                        >
                          <Minus className="size-4" />
                        </button>
                        <span className="w-6 text-center text-sm font-medium">{qty}</span>
                        <button
                          type="button"
                          onClick={() => adjustQuantity(item.id, 1)}
                          className="flex size-8 items-center justify-center text-emerald-700"
                          aria-label={`Increase ${item.name}`}
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer total + save */}
        <div className="border-t border-emerald-100 bg-emerald-50/50 p-4">
          <div className="mb-3 rounded-xl bg-emerald-600 px-3 py-2 text-white">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">
                {totals.count > 0
                  ? `${totals.count} item${totals.count > 1 ? "s" : ""} selected`
                  : "No items selected"}
              </p>
              <p className="text-lg font-bold">{totals.calories} kcal</p>
            </div>
            {totals.count > 0 && (
              <p className="text-xs text-emerald-100">
                P {totals.protein}g · C {totals.carbs}g · F {totals.fat}g
              </p>
            )}
          </div>

          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            disabled={isSaving || totals.count === 0}
            onClick={handleAddToLog}
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Add to Log (محفوظ کریں)"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
