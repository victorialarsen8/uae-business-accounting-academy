import type { Metadata } from "next";
import { Landing } from "@/components/marketing/Landing";
import { OWNER_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "The Financial Founder",
  description: "Learn UAE business accounting, VAT and corporate tax in plain language. Interactive lessons, stories and a tutor. Educational, not tax advice.",
  authors: [{ name: OWNER_NAME }],
  creator: OWNER_NAME,
  openGraph: {
    title: "The Financial Founder · UAE Business Accounting Academy",
    description: "Learn UAE business accounting, VAT and corporate tax interactively. Educational, not tax advice.",
    url: "https://uae-business-accounting-academy.vercel.app",
    siteName: "The Financial Founder",
    type: "website",
    images: [{ url: "https://uae-business-accounting-academy.vercel.app/og-v2.png", width: 1200, height: 630, alt: "The Financial Founder · UAE Business Accounting Academy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Financial Founder · UAE Business Accounting Academy",
    description: "Learn UAE business accounting, VAT and corporate tax in plain language. Interactive lessons, stories and a tutor. Educational, not tax advice.",
    images: ["https://uae-business-accounting-academy.vercel.app/og-v2.png"],
  },
};

export default function LandingPage() {
  return <Landing />;
}
