function getEnvVar(name: string, required = true): string {
  const value = process.env[name];

  if (!value && required) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value ?? "";
}

export const env = {
  supabase: {
    url: () => getEnvVar("NEXT_PUBLIC_SUPABASE_URL"),
    anonKey: () => getEnvVar("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    serviceRoleKey: () => getEnvVar("SUPABASE_SERVICE_ROLE_KEY", false),
  },
  gemini: {
    apiKey: () => getEnvVar("GEMINI_API_KEY", false),
  },
  app: {
    url: () => getEnvVar("NEXT_PUBLIC_APP_URL", false) || "http://localhost:3000",
  },
} as const;
