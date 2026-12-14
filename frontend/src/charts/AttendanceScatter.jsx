import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { COLORS, axisProps, tooltipStyle } from "./chartTheme";

function PointTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div style={tooltipStyle} className="bg-white p-2.5">
      <p className="font-semibold">{p.name}</p>
      <p className="text-ink-soft">{p.roll_number}</p>
      <p>Attendance: {p.attendance}%</p>
      <p>Score: {p.score}%</p>
    </div>
  );
}

export default function AttendanceScatter({ points }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 8, right: 16, left: -8, bottom: 16 }}>
          <CartesianGrid stroke={COLORS.grid} />
          <XAxis type="number" dataKey="attendance" name="Attendance" domain={[20, 100]} unit="%" {...axisProps} label={{ value: "Attendance", position: "insideBottom", offset: -8, fill: COLORS.text, fontSize: 12 }} />
          <YAxis type="number" dataKey="score" name="Score" domain={[0, 100]} unit="%" {...axisProps} label={{ value: "Score", angle: -90, position: "insideLeft", fill: COLORS.text, fontSize: 12 }} />
          <ReferenceLine x={75} stroke={COLORS.medium} strokeDasharray="5 4" label={{ value: "75% rule", fill: COLORS.medium, fontSize: 12, position: "top" }} />
          <ReferenceLine y={40} stroke={COLORS.high} strokeDasharray="5 4" label={{ value: "Pass mark", fill: COLORS.high, fontSize: 12, position: "insideBottomRight" }} />
          <Tooltip content={<PointTip />} cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={points} fill={COLORS.brand} fillOpacity={0.7} />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
