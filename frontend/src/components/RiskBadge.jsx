import { RISK } from "../utils/risk";

export default function RiskBadge({ level }) {
  if (!level) {
    return (
      <span className="inline-flex rounded-full bg-paper px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
        No prediction yet
      </span>
    );
  }
  const r = RISK[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.badge}`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: r.color }} />
      {r.label}
    </span>
  );
}
