import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, axisProps, tooltipStyle } from "./chartTheme";

export default function ScoreDistribution({ data }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="range" {...axisProps} />
          <YAxis allowDecimals={false} {...axisProps} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f2f4f1" }} formatter={(v) => [v, "Students"]} labelFormatter={(l) => `Score ${l}`} />
          <Bar dataKey="students" radius={[6, 6, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.range} fill={d.range === "Below 40" ? COLORS.high : COLORS.brand} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
