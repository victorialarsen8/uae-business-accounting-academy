export function scrollBehavior(reduceMotion: boolean): ScrollBehavior {
  return reduceMotion ? "auto" : "smooth";
}

export function revealTarget(element: HTMLElement | null, reduceMotion: boolean) {
  if (!element || typeof element.scrollIntoView !== "function") return;
  element.scrollIntoView({ behavior: scrollBehavior(reduceMotion), block: "start" });
  if (typeof element.focus === "function") element.focus({ preventScroll: true });
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
