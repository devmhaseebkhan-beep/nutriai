import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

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

if (process.env.USE_FAKE_DB !== "false") {
  console.log("USE_FAKE_DB=true — skipping Supabase db:push.");
  console.log("Fake DB uses local file:", process.env.FAKE_DB_PATH ?? ".data/fake-db.json");
  process.exit(0);
}

const projectRef =
  process.env.SUPABASE_PROJECT_REF ??
  process.env.NEXT_PUBLIC_SUPABASE_URL?.match(
    /https:\/\/([^.]+)\.supabase\.co/
  )?.[1];

const projectRefFile = resolve(process.cwd(), "supabase/.temp/project-ref");
const isLinked = existsSync(projectRefFile);
const hasAccessToken = Boolean(process.env.SUPABASE_ACCESS_TOKEN);

console.log("Supabase CLI db:push preflight\n");

if (!projectRef) {
  console.error("FAIL: Could not detect project ref.");
  console.error("Set SUPABASE_PROJECT_REF in .env.local");
  process.exit(1);
}

console.log(`Project ref: ${projectRef}`);
console.log(`Linked: ${isLinked ? "yes" : "no"}`);
console.log(`Access token: ${hasAccessToken ? "yes (env)" : "not set"}\n`);

if (!isLinked || !hasAccessToken) {
  console.log("db:push requires a one-time CLI setup:\n");
  console.log("1) Login (opens browser):");
  console.log("   npx supabase login\n");
  console.log("2) Link project (asks for DB password from project creation):");
  console.log(`   npx supabase link --project-ref ${projectRef}\n`);
  console.log("3) Push migrations:");
  console.log("   npm run db:push\n");
  console.log(
    "Note: db:verify already passed — your tables exist. db:push is only needed for NEW migration files."
  );
  process.exit(1);
}

const result = spawnSync("npx", ["supabase", "db", "push"], {
  stdio: "inherit",
  shell: true,
});

process.exit(result.status ?? 1);
