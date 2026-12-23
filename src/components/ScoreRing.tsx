/** Circular lesson score. */
export function ScoreRing({ value, max, label, size = 96 }: { value: number; max: number; label: string; size?: number }) {
  const len = 2 * Math.PI * 40;
  const share = max > 0 ? Math.min(1, value / max) : 0;
  return <span className="score-ring" style={{ width: size, height: size }}>
    <svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="40" className="ring-bg" />{share > 0 && <circle cx="48" cy="48" r="40" className="ring-fg" strokeDasharray={`${share * len} ${len}`} />}</svg>
    <span className="ring-text"><b>{value}</b><small>{label}</small></span>
  </span>;
}
