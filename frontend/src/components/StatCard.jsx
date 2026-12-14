import HelpTip from "./HelpTip";

export default function StatCard({ label, value, hint, help, icon: Icon, tone = "text-ink" }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2 text-sm text-ink-soft">
        <span className="flex items-center gap-1.5 font-medium">
          {label}
          {help && <HelpTip text={help} />}
        </span>
        {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
      </div>
      <p className={`mt-2 font-display text-3xl font-bold ${tone}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}
