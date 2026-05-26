import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

const useFakeDb = process.env.USE_FAKE_DB !== "false";

console.log(`Database mode: ${useFakeDb ? "FAKE (local JSON)" : "SUPABASE"}\n`);

if (useFakeDb) {
  const dbPath = resolve(
    process.cwd(),
    process.env.FAKE_DB_PATH ?? ".data/fake-db.json"
  );

  if (!existsSync(dbPath)) {
    console.log("Fake DB file not found yet — it will be created on first signup.");
    console.log(`Expected path: ${dbPath}`);
    process.exit(0);
  }

  const db = JSON.parse(readFileSync(dbPath, "utf8"));
  console.log("OK: Fake DB file exists");
  console.log(`Users: ${db.users?.length ?? 0}`);
  console.log(`Profiles: ${db.profiles?.length ?? 0}`);
  console.log(`Food logs: ${db.foodLogs?.length ?? 0}`);
  console.log(`Exercise logs: ${db.exerciseLogs?.length ?? 0}`);
  console.log(`Weight logs: ${db.weightLogs?.length ?? 0}`);
  console.log(`Family members: ${db.familyMembers?.length ?? 0}`);
  console.log("\nFake DB ready.");
  process.exit(0);
}

const { createClient } = await import("@supabase/supabase-js");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("FAIL: Missing Supabase env vars");
  process.exit(1);
}

const supabase = createClient(url, key);
const tables = [
  "profiles",
  "food_logs",
  "exercise_logs",
  "weight_logs",
  "family_members",
];

console.log(`URL: ${url}`);

for (const table of tables) {
  const { error } = await supabase.from(table).select("*", { count: "exact", head: true });
  if (error) {
    console.error(`MISSING: table "${table}" -> ${error.message}`);
    process.exit(2);
  }
  console.log(`OK: table "${table}" exists`);
}

console.log("\nSupabase setup verified successfully.");
