import { Suspense } from "react";
import { NavigationProgress } from "@/components/ui/navigation-progress";
import type { Metadata, Viewport } from "next";
// Fonts are bundled from npm (Fontsource) rather than fetched from Google at build
// time, so builds never depend on Google Fonts. Families are wired to the
// --font-sans / --font-devanagari / --font-hindi variables in globals.css.
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/500.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import { Providers } from "@/components/providers";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: { default: "Lucous — Learning that feels like play", template: "%s · Lucous" },
  description:
    "Lucous is a gamified learning platform for Indian learners: expert-led courses, interactive games, assignments and progress you can see.",
  applicationName: "Lucous",
  openGraph: {
    type: "website",
    siteName: "Lucous",
    title: "Lucous — Learning that feels like play",
    description: "Expert-led courses, interactive games and visible progress.",
    locale: "en_IN",
    images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "Lucous" }],
  },
  twitter: { card: "summary_large_image", images: ["/brand/og.png"] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0E0B18" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ink-fg"
        >
          Skip to content
        </a>
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
