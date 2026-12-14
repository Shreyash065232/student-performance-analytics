import { CircleHelp } from "lucide-react";
import { useId } from "react";

/** A small "?" that explains a term in plain English on hover or keyboard focus. */
export default function HelpTip({ text }) {
  const id = useId();
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-describedby={id}
        className="rounded-full text-ink-soft/70 hover:text-brand focus-visible:text-brand"
        aria-label="What does this mean?"
      >
        <CircleHelp className="h-4 w-4" />
      </button>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 hidden w-60 -translate-x-1/2 rounded-lg bg-board px-3 py-2 text-left text-xs font-normal leading-relaxed text-chalk shadow-lg group-focus-within:block group-hover:block"
      >
        {text}
      </span>
    </span>
  );
}
