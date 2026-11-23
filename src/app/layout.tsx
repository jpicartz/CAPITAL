import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";

import { HelpMe } from "@/components/HelpMe";
import { SaleNotification } from "@/components/SaleNotification";
import "./globals.css";

// One font everywhere: Inter, bold and tight for headlines, plain for text,
// matching the team's competition material. latin-ext is required: without
// it Spanish accents fall back to a system font mid-word.
const body = Inter({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "CAPITAL",
  description: "Speak about what you sell. We help the world find it.",
  appleWebApp: { capable: true, title: "CAPITAL", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1e2b4f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${body.variable} antialiased`}>
      <body className="min-h-dvh">
        <SaleNotification />
        {children}
        <HelpMe />
      </body>
    </html>
  );
}
