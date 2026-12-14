import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, axisProps, tooltipStyle } from "./chartTheme";

export default function RiskByDepartment({ data }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="department" {...axisProps} />
          <YAxis allowDecimals={false} {...axisProps} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f2f4f1" }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
          <Bar dataKey="High" name="High risk" stackId="r" fill={COLORS.high} />
          <Bar dataKey="Medium" name="Medium risk" stackId="r" fill={COLORS.medium} />
          <Bar dataKey="Low" name="Low risk" stackId="r" fill={COLORS.low} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
