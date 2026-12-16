export const NAV = [
  { href: "/dashboard", label: "My Dashboard" },
  { href: "/", label: "About" },
  { href: "/start", label: "Start here" },
  { href: "/learn", label: "Learn Accounting" },
  { href: "/vat", label: "UAE VAT Academy" },
  { href: "/corporate-tax", label: "Corporate Tax Academy" },
  { href: "/simulator", label: "Business Simulator" },
  { href: "/scenarios", label: "Branching Stories" },
  { href: "/missions", label: "Case Missions" },
  { href: "/calculators", label: "Financial Calculators" },
  { href: "/tutor", label: "AI Accounting Tutor" },
  { href: "/templates", label: "Financial Templates" },
  { href: "/compliance", label: "UAE Compliance Centre" },
  { href: "/dictionary", label: "Accounting Dictionary" },
  { href: "/quizzes", label: "Quizzes and Assessments" },
  { href: "/progress", label: "My Notes and Progress" },
] as const;

export function navActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
