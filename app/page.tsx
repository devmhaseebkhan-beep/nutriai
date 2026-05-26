import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppLogo } from "@/components/shared/app-logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <AppLogo />
          <div className="flex gap-2">
            <Link
              href="/auth/login"
              className="inline-flex h-7 items-center justify-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              Sign in
            </Link>
            <Link
              href="/auth/signup"
              className="inline-flex h-7 items-center justify-center rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-16">
        <section className="max-w-2xl space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">
            Smart nutrition for Pakistan
          </h1>
          <p className="text-lg text-muted-foreground">
            NutriAI Pakistan helps you track meals, exercise, and weight with
            culturally aware AI guidance tailored to local eating habits.
          </p>
          <div className="flex gap-3">
            <Link
              href="/auth/signup"
              className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              Create free account
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              Sign in
            </Link>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>AI food logging</CardTitle>
              <CardDescription>
                Describe your meal in plain language and get calorie and macro estimates.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Personalized targets</CardTitle>
              <CardDescription>
                BMR, TDEE, and macro goals based on your profile and fitness goal.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Caregiver mode</CardTitle>
              <CardDescription>
                Manage nutrition profiles for family members from one account.
              </CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </section>
      </main>
    </div>
  );
}
