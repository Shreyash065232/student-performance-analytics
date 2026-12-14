import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, axisProps, tooltipStyle } from "./chartTheme";

export default function SubjectBars({ data }) {
  const height = Math.max(240, data.length * 30 + 40);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} horizontal={false} />
          <XAxis type="number" domain={[0, 100]} {...axisProps} />
          <YAxis type="category" dataKey="subject" width={170} {...axisProps} />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: "#f2f4f1" }}
            formatter={(v, n, item) => [
              `${v}%${item.payload.pass_rate !== null ? ` (pass rate ${item.payload.pass_rate}%)` : ""}`,
              "Average score",
            ]}
          />
          <Bar dataKey="average_score" radius={[0, 6, 6, 0]}>
            {data.map((d) => (
              <Cell key={d.code} fill={d.average_score < 50 ? COLORS.high : COLORS.brand} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
