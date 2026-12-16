import type { Metadata } from "next";
import { Landing } from "@/components/marketing/Landing";

export const metadata: Metadata = {
  title: "UAE Business Accounting Academy",
  description: "Learn UAE business accounting, VAT and corporate tax in plain language. Interactive lessons, stories and a tutor. Educational, not tax advice.",
  openGraph: {
    title: "UAE Business Accounting Academy",
    description: "Learn UAE business accounting, VAT and corporate tax interactively. Educational, not tax advice.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "UAE Business Accounting Academy" }],
  },
};

export default function LandingPage() {
  return <Landing />;
}
