import type { Metadata } from "next";
import {
  Abril_Fatface,
  Cormorant_Garamond,
  Geist_Mono,
  Tinos,
} from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LanguageProvider } from "@/components/providers/language-provider";
import "./globals.css";

/**
 * Brand type mapping (licensed originals → web-safe stand-ins):
 * - Bright Retro  → Abril Fatface (bold vintage display)
 * - Boston Angel  → Cormorant Garamond (elegant high-contrast serif)
 * - Times New Roman → Tinos (Times-metric body serif)
 *
 * Drop licensed .woff2 files into /public/fonts later and wire via next/font/local
 * to swap in the exact brand faces without changing class names.
 */
const brightRetro = Abril_Fatface({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bright-retro",
  display: "swap",
});

const bostonAngel = Cormorant_Garamond({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-boston-angel",
  display: "swap",
});

const timesBody = Tinos({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-times-body",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "SICMUN — Student International Conference Model United Nations",
    template: "%s | SICMUN",
  },
  description:
    "Register for SICMUN IX — Student International Conference Model United Nations. Independent delegates and school delegations welcome.",
  keywords: ["Model UN", "MUN", "SICMUN", "conference", "registration", "diplomacy"],
  openGraph: {
    title: "SICMUN IX Registration",
    description: "Join hundreds of delegates at SICMUN IX.",
    type: "website",
    images: [{ url: "/sicmun-logo.png", alt: "SICMUN IX" }],
  },
  icons: {
    icon: "/sicmun-logo.png",
    apple: "/sicmun-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${brightRetro.variable} ${bostonAngel.variable} ${timesBody.variable} ${geistMono.variable} min-h-screen font-sans antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
