"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { AppLogo } from "@/components/shared/app-logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const STARTER_PROMPTS = [
  "Aaj lunch mein kya khaaun?",
  "Vegetarian protein options batayein",
  "Roza tor ke baad kya khana behtar hai?",
  "Weight loss ke liye breakfast suggest karein",
];

export function CoachClient() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Assalamualaikum! Main aapka NutriAI coach hoon. Pakistani khaane, weight management, ya exercise ke baare mein koi bhi sawal poochein.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || loading) return;

    setMessages((current) => [
      ...current,
      { id: `u-${Date.now()}`, role: "user", content: text },
    ]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Coach unavailable");
      }

      setMessages((current) => [
        ...current,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: result.data.answer,
        },
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to get reply");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 to-background pb-20 md:pb-6">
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

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-emerald-900">
            <Sparkles className="size-6 text-emerald-600" />
            NutriAI Coach
          </h1>
          <p className="text-sm text-muted-foreground">
            Bilingual AI nutrition guidance (ذاتی غذائی مشیر)
          </p>
        </div>

        <Card className="border-emerald-100 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-emerald-900">
              Chat with coach
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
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
                      "max-w-[80%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm",
                      message.role === "user"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-900"
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-emerald-600" />
                  Soch raha hoon...
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => ask(prompt)}
                  disabled={loading}
                  className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Apna sawal yahan likhein..."
                className="border-emerald-200"
                disabled={loading}
              />
              <Button
                type="submit"
                size="icon"
                className="shrink-0 bg-emerald-600 hover:bg-emerald-700"
                disabled={!input.trim() || loading}
              >
                <Send className="size-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
