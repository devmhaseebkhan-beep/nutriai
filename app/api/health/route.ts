import { NextResponse } from "next/server";
import { useFakeDb } from "@/lib/db/config";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "NutriAI Pakistan",
    database: useFakeDb() ? "fake" : "supabase",
    timestamp: new Date().toISOString(),
  });
}
