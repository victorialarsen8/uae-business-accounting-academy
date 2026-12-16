import type { Metadata } from "next";
import { Landing } from "@/components/marketing/Landing";
import { OWNER_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "The Financial Founder",
  description: "Learn UAE business accounting, VAT and corporate tax in plain language. Interactive lessons, stories and a tutor. Educational, not tax advice.",
  authors: [{ name: OWNER_NAME }],
  creator: OWNER_NAME,
  openGraph: {
    title: "The Financial Founder",
    description: "Learn UAE business accounting, VAT and corporate tax interactively. Educational, not tax advice.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "The Financial Founder" }],
  },
};

export default function LandingPage() {
  return <Landing />;
}
