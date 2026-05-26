import Link from "next/link";
import { Leaf } from "lucide-react";

interface AppLogoProps {
  href?: string;
}

export function AppLogo({ href = "/" }: AppLogoProps) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Leaf className="size-4" aria-hidden="true" />
      </span>
      <span>NutriAI Pakistan</span>
    </Link>
  );
}
