"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Loader2,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { FoodItem, MealType, ParsedFoodItem } from "@/types";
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

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface EditableFoodItem extends ParsedFoodItem {
  servings: number;
  baseCalories: number;
  baseProtein: number;
  baseCarbs: number;
  baseFat: number;
}

interface FoodChatModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  meal: MealType;
  date: string;
}

function toEditableItems(items: ParsedFoodItem[]): EditableFoodItem[] {
  return items.map((item) => ({
    ...item,
    servings: 1,
    baseCalories: item.calories,
    baseProtein: item.protein,
    baseCarbs: item.carbs,
    baseFat: item.fat,
  }));
}

function scaledItem(item: EditableFoodItem): EditableFoodItem {
  return {
    ...item,
    calories: Math.round(item.baseCalories * item.servings),
    protein: Math.round(item.baseProtein * item.servings),
    carbs: Math.round(item.baseCarbs * item.servings),
    fat: Math.round(item.baseFat * item.servings),
  };
}

function toFoodLogItem(item: EditableFoodItem, meal: MealType): FoodItem {
  const scaled = scaledItem(item);
  const quantityMatch = item.quantity.match(/[\d.]+/);
  const quantity = quantityMatch ? Number(quantityMatch[0]) * item.servings : item.servings;

  return {
    name: item.nameUrdu ? `${item.name} (${item.nameUrdu})` : item.name,
    quantity,
    unit: item.quantity.replace(/^[\d.\s]+/, "").trim() || "serving",
    calories: scaled.calories,
    protein: scaled.protein,
    carbs: scaled.carbs,
    fat: scaled.fat,
    meal,
  };
}

function confidenceColor(confidence: ParsedFoodItem["confidence"]) {
  switch (confidence) {
    case "high":
      return "bg-emerald-100 text-emerald-700";
    case "medium":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-red-100 text-red-700";
  }
}

export function FoodChatModal({
  open,
  onClose,
  onSaved,
  meal: initialMeal,
  date,
}: FoodChatModalProps) {
  const [meal, setMeal] = useState<MealType>(initialMeal);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Assalam o Alaikum! Apna khana Urdu ya English mein likhein — jaise \"2 roti aur daal chawal\" 🍽️",
    },
  ]);
  const [input, setInput] = useState("");
  const [parsedItems, setParsedItems] = useState<EditableFoodItem[] | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setMeal(initialMeal);
      setParsedItems(null);
      setInput("");
      inputRef.current?.focus();
    }
  }, [open, initialMeal]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, parsedItems, isParsing]);

  if (!open) return null;

  async function handleSend() {
    const text = input.trim();
    if (!text || isParsing) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setIsParsing(true);
    setParsedItems(null);

    try {
      const response = await fetch("/api/food/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Failed to parse food");
      }

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: result.data.message,
      };

      setMessages((current) => [...current, assistantMessage]);
      setParsedItems(toEditableItems(result.data.items));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to parse food");
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "Sorry, main abhi parse nahi kar saka. Dobara try karein ya alag tareeqe se likhein.",
        },
      ]);
    } finally {
      setIsParsing(false);
    }
  }

  async function handleConfirm() {
    if (!parsedItems?.length) return;

    setIsSaving(true);
    try {
      const items = parsedItems.map((item) => toFoodLogItem(item, meal));

      const response = await fetch("/api/food-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, items, append: true }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Failed to save food log");
      }

      toast.success("Food logged successfully! (کھانا محفوظ ہو گیا)");
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save food");
    } finally {
      setIsSaving(false);
    }
  }

  function updateItemServings(index: number, servings: number) {
    if (!parsedItems || servings <= 0) return;
    setParsedItems(
      parsedItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, servings } : item
      )
    );
  }

  const totals = parsedItems?.reduce(
    (acc, item) => {
      const scaled = scaledItem(item);
      return {
        calories: acc.calories + scaled.calories,
        protein: acc.protein + scaled.protein,
        carbs: acc.carbs + scaled.carbs,
        fat: acc.fat + scaled.fat,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div className="flex h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[85vh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-600 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="size-5" />
            <div>
              <p className="font-semibold">Log Food via Chat</p>
              <p className="text-xs text-emerald-100">چیٹ سے کھانا درج کریں</p>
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

        {/* Chat messages */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex gap-2",
                message.role === "user" ? "flex-row-reverse" : "flex-row"
              )}
            >
              <div
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full",
                  message.role === "user"
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-100 text-emerald-700"
                )}
              >
                {message.role === "user" ? (
                  <User className="size-4" />
                ) : (
                  <Bot className="size-4" />
                )}
              </div>
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-3 py-2 text-sm",
                  message.role === "user"
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-900"
                )}
              >
                {message.content}
              </div>
            </div>
          ))}

          {isParsing && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-emerald-600" />
              Parsing your meal... (تجزیہ ہو رہا ہے)
            </div>
          )}

          {/* Parsed results */}
          {parsedItems && parsedItems.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3">
              <p className="text-sm font-semibold text-emerald-900">
                Parsed Items (تفصیل) — edit & confirm
              </p>

              {parsedItems.map((item, index) => {
                const scaled = scaledItem(item);
                return (
                  <div
                    key={`${item.name}-${index}`}
                    className="space-y-2 rounded-xl border border-emerald-100 bg-white p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-emerald-900">{item.name}</p>
                        {item.nameUrdu && (
                          <p className="text-sm text-muted-foreground">{item.nameUrdu}</p>
                        )}
                        <p className="text-xs text-muted-foreground">{item.quantity}</p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase",
                          confidenceColor(item.confidence)
                        )}
                      >
                        {item.confidence}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Label className="shrink-0 text-xs">Qty ×</Label>
                      <Input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={item.servings}
                        onChange={(e) =>
                          updateItemServings(index, Number(e.target.value))
                        }
                        className="h-8"
                      />
                      <span className="text-sm font-semibold text-emerald-700">
                        {scaled.calories} kcal
                      </span>
                    </div>

                    <div className="flex gap-3 text-xs text-muted-foreground">
                      <span>P: {scaled.protein}g</span>
                      <span>C: {scaled.carbs}g</span>
                      <span>F: {scaled.fat}g</span>
                    </div>
                  </div>
                );
              })}

              {totals && (
                <div className="rounded-xl bg-emerald-600 px-3 py-2 text-sm text-white">
                  <p className="font-semibold">Total: {totals.calories} kcal</p>
                  <p className="text-xs text-emerald-100">
                    Protein {totals.protein}g · Carbs {totals.carbs}g · Fat {totals.fat}g
                  </p>
                </div>
              )}

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                disabled={isSaving}
                onClick={handleConfirm}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Confirm & Save (محفوظ کریں)"
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="border-t border-emerald-100 bg-white p-3">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='e.g. "2 roti aur daal chawal"'
              className="border-emerald-200"
              disabled={isParsing || isSaving}
            />
            <Button
              type="submit"
              size="icon"
              className="shrink-0 bg-emerald-600 hover:bg-emerald-700"
              disabled={!input.trim() || isParsing || isSaving}
            >
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
