export function isNextLesson(href: string, nextHref: string | null | undefined): boolean {
  return Boolean(nextHref) && href === nextHref;
}
