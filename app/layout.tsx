import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Scola", template: "%s · Scola" },
  description: "A calm tutoring and mini-school platform.",
  appleWebApp: { capable: true, title: "Scola", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0EA5E9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-scola-bg text-scola-ink antialiased`}>{children}</body>
    </html>
  );
}
