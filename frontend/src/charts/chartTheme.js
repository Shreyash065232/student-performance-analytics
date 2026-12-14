export const COLORS = {
  brand: "#2b59e8",
  board: "#1d3832",
  teal: "#3d9a86",
  grid: "#e5eae7",
  text: "#5a6a64",
  high: "#b8322a",
  medium: "#c58a00",
  low: "#1f7a4a",
};

export const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid #dde3df",
  boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
  fontSize: 13,
};

export const axisProps = {
  tick: { fill: COLORS.text, fontSize: 12 },
  axisLine: { stroke: COLORS.grid },
  tickLine: false,
};
