import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, axisProps, tooltipStyle } from "./chartTheme";

export default function SemesterLine({ data }) {
  const rows = data.map((d) => ({ ...d, label: `Sem ${d.semester}` }));
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis domain={[0, 100]} {...axisProps} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v, n, item) => [`${v}% (${item.payload.students} students)`, "Average score"]} />
          <Line type="monotone" dataKey="average_score" stroke={COLORS.brand} strokeWidth={3} dot={{ r: 4, fill: COLORS.brand }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
