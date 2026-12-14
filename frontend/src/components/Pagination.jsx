import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, pages, total, pageSize, onPage }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <p className="text-ink-soft">
        Showing {from} to {to} of {total}
      </p>
      <div className="flex items-center gap-2">
        <button className="btn btn-outline" onClick={() => onPage(page - 1)} disabled={page <= 1}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        <span className="px-1">
          Page {page} of {pages}
        </span>
        <button className="btn btn-outline" onClick={() => onPage(page + 1)} disabled={page >= pages}>
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
