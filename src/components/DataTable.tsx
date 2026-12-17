import React from "react";
import { ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";

export interface TableColumn {
  key: string;
  label: string;
  className?: string;
  sortable?: boolean;
  sortByField?: string;
}

export interface TableRow {
  id: string;
  expandedContent?: React.ReactNode;
  [key: string]: React.ReactNode;
}

interface DataTableProps {
  columns: TableColumn[];
  rows: TableRow[];
  sortBy?: string;
  sortType?: "asc" | "desc";
  onSort?: (key: string) => void;
}

/**
 * Cells stay on one line and the table scrolls sideways when it is wider than the screen, instead of
 * squeezing columns to a word per line. A column that sets its own wrapping or width keeps it.
 */
function cellClass(column: TableColumn) {
  const own = column.className ?? "";
  return /whitespace-|min-w-/.test(own) ? own : `whitespace-nowrap ${own}`;
}

/** The actions column stays pinned to the right edge while the table scrolls. */
const STICKY_ACTIONS = "sticky right-0 z-10 shadow-[-10px_0_12px_-10px_rgba(15,23,42,0.25)]";
const isActions = (column: TableColumn) => column.key === "actions";

export function DataTable({ columns, rows, sortBy, sortType, onSort }: DataTableProps) {
  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto touch-scroll">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-[var(--color-primary)]/5 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-4 py-3 sm:py-4 xl:px-5 ${isActions(column) ? `${STICKY_ACTIONS} bg-slate-50` : ""} ${column.className ?? ""} ${column.sortable ? "cursor-pointer select-none hover:text-slate-700" : ""}`}
                  onClick={() => column.sortable && onSort?.(column.sortByField ?? column.key)}
                >
                  <div className="flex items-center gap-1">
                    {column.label}
                    {column.sortable && (
                      <span className="text-slate-400">
                        {sortBy === (column.sortByField ?? column.key) ? (
                          sortType === "asc" ? <ArrowUp className="h-3 w-3 text-[var(--color-primary)]" /> : <ArrowDown className="h-3 w-3 text-[var(--color-primary)]" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {rows.length ? (
              rows.map((row) => (
                <React.Fragment key={row.id}>
                  <tr className="group hover:bg-slate-50/80 transition">
                    {columns.map((column) => (
                      <td
                        key={`${row.id}-${column.key}`}
                        className={`px-4 py-3 sm:py-4 xl:px-5 ${isActions(column) ? `${STICKY_ACTIONS} bg-white group-hover:bg-slate-50` : ""} ${cellClass(column)}`}
                      >
                        {row[column.key]}
                      </td>
                    ))}
                  </tr>
                  {row.expandedContent && (
                    <tr className="bg-slate-50/30">
                      <td colSpan={columns.length} className="p-0 border-b border-slate-100">
                        {row.expandedContent}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-12 text-center text-sm text-slate-500"
                >
                  Không có dữ liệu để hiển thị.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
