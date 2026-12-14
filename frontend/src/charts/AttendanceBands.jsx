import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, axisProps, tooltipStyle } from "./chartTheme";

export default function AttendanceBands({ data }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="band" {...axisProps} />
          <YAxis domain={[0, 100]} {...axisProps} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f2f4f1" }} formatter={(v, name, item) => [`${v ?? "-"}% (${item.payload.students} students)`, "Average score"]} />
          <Bar dataKey="average_score" fill={COLORS.teal} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
