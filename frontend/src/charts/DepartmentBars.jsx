import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, axisProps, tooltipStyle } from "./chartTheme";

export default function DepartmentBars({ data }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="department" {...axisProps} />
          <YAxis domain={[0, 100]} {...axisProps} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f2f4f1" }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
          <Bar dataKey="average_score" name="Average score" fill={COLORS.brand} radius={[6, 6, 0, 0]} />
          <Bar dataKey="average_attendance" name="Average attendance" fill={COLORS.teal} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
