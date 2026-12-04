import type { Metadata, Viewport } from "next";
import { Baloo_2, Noto_Sans_Devanagari, Poppins } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

/** Poppins across the whole product — regular for body, semibold/bold for headings. */
const sans = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-devanagari",
  display: "swap",
});

/** Bold, friendly Devanagari display face for Hindi headlines. */
const hindi = Baloo_2({
  subsets: ["devanagari", "latin"],
  weight: ["600", "700", "800"],
  variable: "--font-hindi",
  display: "swap",
});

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
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0E0B18" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${sans.variable} ${devanagari.variable} ${hindi.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ink-fg"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
