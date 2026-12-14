import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

/**
 * columns: [{ key, header, sortKey?, render?(row), align?, className? }]
 * If a column has sortKey, its header becomes a sort button.
 */
export default function DataTable({ columns, rows, rowKey, sortBy, order, onSort, onRowClick }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-paper/60 text-ink-soft">
            {columns.map((col) => {
              const active = col.sortKey && sortBy === col.sortKey;
              const Icon = !active ? ArrowUpDown : order === "asc" ? ArrowUp : ArrowDown;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (order === "asc" ? "ascending" : "descending") : undefined}
                  className={`px-4 py-3 font-semibold ${col.align === "right" ? "text-right" : ""}`}
                >
                  {col.sortKey && onSort ? (
                    <button
                      className="inline-flex items-center gap-1 hover:text-ink"
                      onClick={() => onSort(col.sortKey)}
                    >
                      {col.header}
                      <Icon className={`h-3.5 w-3.5 ${active ? "text-brand" : "opacity-50"}`} />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row[rowKey]}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-line/70 last:border-0 ${onRowClick ? "cursor-pointer hover:bg-brand-tint/40" : ""}`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""} ${col.className ?? ""}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
