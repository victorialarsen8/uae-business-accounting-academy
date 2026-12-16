export function BrandLockup({ variant = "full" }: { variant?: "full" | "compact" | "hero" }) {
  const eyebrow = <span className="block text-balance text-[0.68rem] tracking-[0.16em] text-gold uppercase">The Financial Founder</span>;
  if (variant === "compact") return <span className="min-w-0 leading-tight">{eyebrow}</span>;
  if (variant === "hero") {
    return (
      <div className="min-w-0">
        <p className="text-balance text-xs tracking-[0.18em] text-gold uppercase sm:tracking-[0.22em]">The Financial Founder</p>
        <h1 className="font-display mt-3 text-balance text-[clamp(1.7rem,7vw,4.5rem)] leading-[1.05] text-ink">UAE Business Accounting Academy</h1>
      </div>
    );
  }
  return (
    <span className="min-w-0 leading-tight">
      {eyebrow}
      <span className="font-display mt-1 block text-balance text-[clamp(1rem,2.2vw,1.35rem)] leading-tight text-ink">UAE Business Accounting Academy</span>
    </span>
  );
}
