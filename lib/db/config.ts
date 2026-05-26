export function useFakeDb(): boolean {
  return process.env.USE_FAKE_DB !== "false";
}

export const SESSION_COOKIE = "nutriai_session";

export function getSessionSecret(): string {
  return (
    process.env.FAKE_DB_SESSION_SECRET ??
    "nutriai-dev-secret-change-in-production"
  );
}

export function getFakeDbPath(): string {
  return process.env.FAKE_DB_PATH ?? ".data/fake-db.json";
}
