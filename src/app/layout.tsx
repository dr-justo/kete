import type { Metadata, Viewport } from "next";

import { hanken, spline, young } from "@/lib/fonts";
import { SITE } from "@/lib/site";

import "./globals.css";

const origin = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: SITE.title,
  description: SITE.description,
  authors: [{ name: SITE.author, url: SITE.authorUrl }],
  openGraph: {
    title: SITE.title,
    description: SITE.description,
    type: "website",
    locale: "en_GB",
    siteName: SITE.name,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#efe7d7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${young.variable} ${hanken.variable} ${spline.variable}`}>
      <body>{children}</body>
    </html>
  );
}
