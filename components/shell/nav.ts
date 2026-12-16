export const NAV = [
  { href: "/dashboard", label: "My Dashboard" },
  { href: "/", label: "About" },
  { href: "/start", label: "Start here" },
  { href: "/learn", label: "Lessons" },
  { href: "/vat", label: "UAE VAT Academy" },
  { href: "/corporate-tax", label: "Corporate Tax Academy" },
  { href: "/simulator", label: "Business Simulator" },
  { href: "/scenarios", label: "Stories" },
  { href: "/missions", label: "Missions" },
  { href: "/calculators", label: "Calculators" },
  { href: "/tutor", label: "Tutor" },
  { href: "/templates", label: "Templates" },
  { href: "/compliance", label: "Compliance" },
  { href: "/dictionary", label: "Dictionary" },
  { href: "/quizzes", label: "Quizzes" },
  { href: "/progress", label: "Notes" },
] as const;

export function navActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
