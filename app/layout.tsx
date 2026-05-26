import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/shared/error-boundary";
import { BottomNav } from "@/components/navigation/bottom-nav";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "NutriAI Pakistan",
    template: "%s | NutriAI Pakistan",
  },
  description:
    "AI-powered nutrition and weight management platform tailored for Pakistan. Track Pakistani meals, get bilingual AI guidance, and reach your goals.",
  applicationName: "NutriAI Pakistan",
  manifest: "/manifest.webmanifest",
  keywords: [
    "Pakistani nutrition",
    "calorie tracker",
    "weight management",
    "desi food calories",
    "Urdu nutrition app",
    "NutriAI",
  ],
  authors: [{ name: "NutriAI Pakistan" }],
  creator: "NutriAI Pakistan",
  publisher: "NutriAI Pakistan",
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: siteUrl,
    siteName: "NutriAI Pakistan",
    title: "NutriAI Pakistan — Smart nutrition for Pakistan",
    description:
      "Track Pakistani meals in Urdu or English. Personalized calorie targets, exercise tracking, and AI nutrition coaching.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "NutriAI Pakistan",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NutriAI Pakistan",
    description:
      "AI-powered nutrition tracker built for Pakistani cuisine and habits.",
    images: ["/og.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "NutriAI",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/apple-touch-icon.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} min-h-screen font-sans antialiased`}
      >
        <ErrorBoundary>{children}</ErrorBoundary>
        <BottomNav />
        <Toaster richColors closeButton />
        <ServiceWorkerRegistration />
        <InstallPrompt />
      </body>
    </html>
  );
}
