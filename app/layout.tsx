import type { Metadata } from "next";
import { Cormorant_Garamond, Outfit } from "next/font/google";
import { AcademyProvider } from "@/components/academy/AcademyProvider";
import { OWNER_NAME } from "@/lib/brand";
import { AppShell } from "@/components/shell/AppShell";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const title = "The Financial Founder";
const shareTitle = "The Financial Founder · UAE Business Accounting Academy";
const description = "Learn UAE business accounting, VAT and corporate tax. Educational, not tax advice.";
const siteUrl = "https://uae-business-accounting-academy.vercel.app";
const shareImage = `${siteUrl}/og-v2.png`;

export const metadata: Metadata = {
  metadataBase: new URL("https://uae-business-accounting-academy.vercel.app"),
  title,
  description,
  applicationName: title,
  authors: [{ name: OWNER_NAME }],
  creator: OWNER_NAME,
  appleWebApp: { capable: true, title: "Financial Founder" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: shareTitle,
    description,
    url: siteUrl,
    siteName: title,
    type: "website",
    images: [{ url: shareImage, width: 1200, height: 630, alt: shareTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description,
    images: [shareImage],
  },
};

const themeBoot = `
try {
  var raw = localStorage.getItem("uaa.v1");
  var theme = "system";
  if (raw) theme = JSON.parse(raw).theme || "system";
  var dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
} catch (e) {}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${display.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="min-h-full antialiased">
        <AcademyProvider>
          <AppShell>{children}</AppShell>
        </AcademyProvider>
      </body>
    </html>
  );
}
