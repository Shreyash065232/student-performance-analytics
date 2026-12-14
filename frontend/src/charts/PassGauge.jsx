import { RISK, riskFromProbability } from "../utils/risk";

/**
 * Half-circle gauge for the chance of passing.
 * The two tick marks show where the risk levels change (40% and 70%).
 */
export default function PassGauge({ value, size = 260 }) {
  const level = riskFromProbability(value);
  const color = RISK[level].color;

  const cx = 130, cy = 130, r = 100;
  const point = (percent, radius = r) => {
    const angle = Math.PI * (1 - percent / 100);
    return [cx + radius * Math.cos(angle), cy - radius * Math.sin(angle)];
  };
  const arc = (from, to) => {
    const [x1, y1] = point(from);
    const [x2, y2] = point(to);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 50 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  const tick = (p) => {
    const [x1, y1] = point(p, r - 16);
    const [x2, y2] = point(p, r + 16);
    return <line key={p} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1b2a26" strokeWidth="2" />;
  };

  return (
    <figure className="mx-auto text-center" style={{ width: size }}>
      <svg viewBox="0 0 260 160" role="img" aria-label={`Chance of passing: ${value} percent. ${RISK[level].label}.`}>
        <path d={arc(0, 100)} fill="none" stroke="#e5eae7" strokeWidth="22" strokeLinecap="round" />
        {value > 0 && <path d={arc(0, Math.max(value, 0.5))} fill="none" stroke={color} strokeWidth="22" strokeLinecap="round" />}
        {[40, 70].map(tick)}
        <text x={cx} y={cy - 18} textAnchor="middle" fontSize="46" fontWeight="700" fill="#1b2a26" style={{ fontFamily: "var(--font-display)" }}>
          {Math.round(value)}%
        </text>
        <text x={cx} y={cy + 6} textAnchor="middle" fontSize="13" fill="#5a6a64">
          chance of passing
        </text>
        <text x={point(0)[0]} y={cy + 24} textAnchor="middle" fontSize="11" fill="#5a6a64">0</text>
        <text x={point(100)[0]} y={cy + 24} textAnchor="middle" fontSize="11" fill="#5a6a64">100</text>
      </svg>
    </figure>
  );
}
