export function NextCue({ cueKey, children }: { cueKey: string; children: React.ReactNode }) {
  return (
    <span key={cueKey} className="next-cue">
      <span className="next-chevron" aria-hidden="true">›</span>
      {children}
    </span>
  );
}
