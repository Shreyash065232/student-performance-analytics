import HelpTip from "./HelpTip";

/** White box with a title. Used around charts and tables. */
export default function Card({ title, subtitle, help, action, children, className = "" }) {
  return (
    <section className={`card p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-lg font-semibold">
              {title}
              {help && <HelpTip text={help} />}
            </h2>
            {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
