import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";

import { SaleNotification } from "@/components/SaleNotification";
import "./globals.css";

// latin-ext is required: without it Spanish accents fall back to a system font
// mid-word.
const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
});

const body = Figtree({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "TradeBridge",
  description: "Speak about what you sell. We help the world find it.",
  appleWebApp: { capable: true, title: "TradeBridge", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf5ec",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh">
        <SaleNotification />
        {children}
      </body>
    </html>
  );
}
