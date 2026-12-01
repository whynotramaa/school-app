import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Fraunces } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const sans = localFont({ src: "./fonts/matter-vf.woff2", variable: "--font-matter", weight: "100 1000", display: "swap" });
const accent = Fraunces({ subsets: ["latin"], style: "italic", axes: ["SOFT", "WONK", "opsz"], variable: "--font-accent", display: "swap" });
const serif = localFont({ src: "./fonts/season-mix-vf.woff2", variable: "--font-season", weight: "300 900", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Campus", template: "%s · Campus" },
  description: "One school operating system for attendance, fees, exams, transport and every parent update.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f7" },
    { media: "(prefers-color-scheme: dark)", color: "#111113" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${serif.variable} ${accent.variable}`}>
      <body className="cp-root min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
