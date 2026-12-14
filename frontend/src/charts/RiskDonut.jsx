import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { RISK } from "../utils/risk";
import { tooltipStyle } from "./chartTheme";

export default function RiskDonut({ counts }) {
  const data = ["High", "Medium", "Low"].map((level) => ({
    name: RISK[level].label,
    level,
    value: counts[level] ?? 0,
  }));
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div>
      <div className="relative h-52">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={total ? 2 : 0} stroke="none">
              {data.map((d) => (
                <Cell key={d.level} fill={RISK[d.level].color} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold">{total}</span>
          <span className="text-xs text-ink-soft">students predicted</span>
        </div>
      </div>
      <ul className="mt-2 space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.level} className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: RISK[d.level].color }} />
              {d.name}
              <span className="text-ink-soft">({RISK[d.level].meaning.toLowerCase()})</span>
            </span>
            <strong>{d.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
