/** Shows which numbers helped or hurt the most. Bars are relative to each other. */
export default function FactorBars({ factors, limit = 5 }) {
  const shown = factors.slice(0, limit);
  return (
    <ul className="space-y-3">
      {shown.map((f) => {
        const helps = f.effect === "helps";
        return (
          <li key={f.feature}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{f.label}</span>
              <span className={helps ? "text-low" : "text-high"}>
                {helps ? "Helps" : "Hurts"} ({f.value}
                {["attendance", "internal", "assignment", "practical", "midterm", "previous_semester_percentage"].includes(f.feature) ? "%" : ""})
              </span>
            </div>
            <div className="h-2 rounded-full bg-paper">
              <div
                className="h-2 rounded-full"
                style={{ width: `${Math.max(f.strength, 4)}%`, background: helps ? "#1f7a4a" : "#b8322a" }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
