import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const dbPath = resolve(process.cwd(), ".data/fake-db.json");

function hashPassword(password) {
  return createHash("sha256").update(password).digest("hex");
}

function readDb() {
  if (!existsSync(dbPath)) {
    return {
      users: [],
      profiles: [],
      foodLogs: [],
      exerciseLogs: [],
      weightLogs: [],
      familyMembers: [],
    };
  }

  return JSON.parse(readFileSync(dbPath, "utf8"));
}

function writeDb(data) {
  mkdirSync(dirname(dbPath), { recursive: true });
  writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf8");
}

const db = readDb();

if (db.users.some((user) => user.email === "demo@nutriai.pk")) {
  console.log("Demo user already exists.");
  process.exit(0);
}

const userId = randomUUID();
const timestamp = new Date().toISOString();

db.users.push({
  id: userId,
  email: "demo@nutriai.pk",
  passwordHash: hashPassword("password123"),
  createdAt: timestamp,
});

db.profiles.push({
  id: randomUUID(),
  user_id: userId,
  name: "Demo User",
  age: 28,
  gender: "male",
  height: 175,
  weight: 78,
  activity_level: "moderate",
  goal: "lose_weight",
  target_weight: 72,
  timeline_weeks: 12,
  bmr: 1750,
  tdee: 2712,
  target_calories: 1712,
  macros: { protein: 128, carbs: 193, fat: 48 },
  onboarding_completed: true,
  created_at: timestamp,
  updated_at: timestamp,
});

writeDb(db);

console.log("Demo user seeded:");
console.log("  email: demo@nutriai.pk");
console.log("  password: password123");
