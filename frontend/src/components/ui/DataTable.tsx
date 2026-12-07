import {
  type ColumnDef,
  type SortingFn,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";

export type { ColumnDef } from "@tanstack/react-table";

/** Sort by a fixed order (pipeline stages, contact statuses) instead of A to Z. */
export function orderSort<T>(order: readonly string[], get: (row: T) => string): SortingFn<T> {
  return (a, b) => order.indexOf(get(a.original)) - order.indexOf(get(b.original));
}

export function matchesSearch(texts: (string | number | null | undefined)[], query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return texts.some((t) => t != null && String(t).toLowerCase().includes(q));
}

/**
 * A brand-styled table: search (by `searchText`), three-click sort (asc, desc, none), row click,
 * and a plain-words empty state. Empty values sort last (concern 11) when accessors return undefined.
 */
export function DataTable<T>({
  data,
  columns,
  search = "",
  searchText,
  onClearSearch,
  onRowClick,
  rowLabel,
  noun = "records",
  emptyText,
}: {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  search?: string;
  searchText?: (row: T) => (string | number | null | undefined)[];
  onClearSearch?: () => void;
  onRowClick?: (row: T) => void;
  rowLabel?: (row: T) => string;
  noun?: string;
  emptyText?: ReactNode;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const rows = useMemo(
    () => (searchText && search.trim() ? data.filter((r) => matchesSearch(searchText(r), search)) : data),
    [data, search, searchText],
  );
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    sortDescFirst: false,
    enableSortingRemoval: true,
    enableMultiSort: false,
  });

  const onRowKey = (e: KeyboardEvent, row: T) => {
    if (e.key === "Enter" && onRowClick) onRowClick(row);
  };

  if (rows.length === 0) {
    return search.trim() ? (
      <EmptyState
        title={`No ${noun} match "${search.trim()}".`}
        action={
          onClearSearch && (
            <Button variant="quiet" size="sm" onClick={onClearSearch}>
              Clear search
            </Button>
          )
        }
      >
        Check the spelling, or search for part of a name.
      </EmptyState>
    ) : (
      <EmptyState title={emptyText ?? `No ${noun} yet.`} />
    );
  }

  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const canSort = header.column.getCanSort();
                const align = (header.column.columnDef.meta as { align?: string } | undefined)?.align;
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : canSort ? "none" : undefined
                    }
                    className={cn(
                      "px-2 pb-2.5 text-xs font-semibold whitespace-nowrap text-slate",
                      align === "right" && "text-right",
                    )}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md hover:text-midnight",
                          sorted && "text-midnight",
                          align === "right" && "flex-row-reverse",
                        )}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === "asc" ? (
                          <ArrowUp size={13} aria-hidden />
                        ) : sorted === "desc" ? (
                          <ArrowDown size={13} aria-hidden />
                        ) : (
                          <ChevronsUpDown size={13} className="opacity-50" aria-hidden />
                        )}
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              tabIndex={onRowClick ? 0 : undefined}
              aria-label={rowLabel?.(row.original)}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              onKeyDown={(e) => onRowKey(e, row.original)}
              className={cn(
                "group outline-none [&>td]:shadow-[0_-1px_0_var(--color-page)]",
                onRowClick && "cursor-pointer hover:bg-page/70 focus-visible:bg-page",
              )}
            >
              {row.getVisibleCells().map((cell) => {
                const align = (cell.column.columnDef.meta as { align?: string } | undefined)?.align;
                return (
                  <td
                    key={cell.id}
                    className={cn(
                      "h-[52px] px-2 align-middle first:rounded-l-lg last:rounded-r-lg",
                      align === "right" && "text-right",
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
