import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Figtree, Lora, Playfair_Display } from "next/font/google";

import { HelpMe } from "@/components/HelpMe";
import { SaleNotification } from "@/components/SaleNotification";
import "./globals.css";

// One clean sans for everything, like the teammate's CAPITAL mock. latin-ext is
// required: without it Spanish accents fall back to a system font mid-word.
const body = Figtree({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

// The pitch deck's two faces: Playfair Display for headlines, Lora for italic lines.
const headline = Playfair_Display({
  variable: "--font-headline",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin", "latin-ext"],
  style: ["italic", "normal"],
  weight: ["400"],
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
    <html lang="es" className={`${body.variable} ${headline.variable} ${lora.variable} antialiased`}>
      <body className="min-h-dvh">
        <SaleNotification />
        {children}
        <HelpMe />
      </body>
    </html>
  );
}
