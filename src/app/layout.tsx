import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { THEME_COLORS, themeScript } from "./theme-script";
import "./globals.css";

const figtree = localFont({
  src: "./fonts/figtree-variable.woff2",
  weight: "300 900",
  variable: "--font-figtree",
  display: "swap",
});

const cormorant = localFont({
  src: [
    { path: "./fonts/cormorant-infant-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/cormorant-infant-600-italic.woff2", weight: "600", style: "italic" },
  ],
  variable: "--font-cormorant",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  title: { default: "BLOOMFIT", template: "%s · BLOOMFIT" },
  description: "Bloom into your strongest self. A gentle home for food, movement and self-care.",
  applicationName: "BLOOMFIT",
  appleWebApp: { capable: true, title: "BLOOMFIT", statusBarStyle: "default" },
  formatDetection: { telephone: false, date: false, address: false, email: false },
  // A private app has no business in search results.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: THEME_COLORS.light,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
