"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function downloadCsv(filename: string, rows: string[][]) {
  const content = rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? "");
          if (value.includes(",") || value.includes('"') || value.includes("\n")) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        })
        .join(","),
    )
    .join("\n");

  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

interface AdminDataTableProps {
  title: string;
  description?: string;
  columns: string[];
  rows: string[][];
  searchPlaceholder?: string;
  exportName?: string;
  /** Ids parallel to `rows`; enables row selection when paired with onRowSelect. */
  rowIds?: string[];
  onRowSelect?: (id: string) => void;
  /** Rows used for CSV export when the export should carry more columns than the table shows. */
  exportColumns?: string[];
  exportRows?: string[][];
  toolbar?: React.ReactNode;
}

export function AdminDataTable({
  title,
  description,
  columns,
  rows,
  searchPlaceholder = "Search…",
  exportName = "export.csv",
  rowIds,
  onRowSelect,
  exportColumns,
  exportRows,
  toolbar,
}: AdminDataTableProps) {
  const [query, setQuery] = useState("");
  const [sortCol, setSortCol] = useState(0);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const filtered = useMemo(() => {
    const indexed = rows.map((cells, index) => ({
      cells,
      id: rowIds?.[index],
      index,
    }));
    const q = query.trim().toLowerCase();
    const next = q
      ? indexed.filter((row) =>
          row.cells.some((cell) => cell.toLowerCase().includes(q)),
        )
      : indexed;

    return next.slice().sort((a, b) => {
      const left = a.cells[sortCol] ?? "";
      const right = b.cells[sortCol] ?? "";
      const cmp = left.localeCompare(right, undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [query, rowIds, rows, sortCol, sortDir]);

  function handleExport() {
    if (exportRows && exportColumns) {
      const visible = new Set(filtered.map((row) => row.index));
      downloadCsv(exportName, [
        exportColumns,
        ...exportRows.filter((_, index) => visible.has(index)),
      ]);
      return;
    }
    downloadCsv(exportName, [columns, ...filtered.map((row) => row.cells)]);
  }

  function toggleSort(index: number) {
    if (sortCol === index) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(index);
      setSortDir("asc");
    }
  }

  return (
    <div className="panel overflow-hidden">
      <div className="panel p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {description ? (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {toolbar}
            <div className="relative">
              <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                className="pl-9 sm:w-64"
              />
            </div>
            <Button variant="outline" onClick={handleExport}>
              Export CSV
            </Button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-border/60">
                {columns.map((column, index) => (
                  <th key={column} className="pb-3 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleSort(index)}
                      className={cn(
                        "text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground",
                        sortCol === index && "text-foreground",
                      )}
                    >
                      {column}
                      {sortCol === index ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No rows match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const selectable = Boolean(row.id && onRowSelect);
                  return (
                    <tr
                      key={row.id ?? `${row.cells[0]}-${row.index}`}
                      onClick={
                        selectable
                          ? () => onRowSelect?.(row.id as string)
                          : undefined
                      }
                      tabIndex={selectable ? 0 : undefined}
                      onKeyDown={
                        selectable
                          ? (event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                onRowSelect?.(row.id as string);
                              }
                            }
                          : undefined
                      }
                      className={cn(
                        "border-b border-border/40 last:border-0",
                        selectable &&
                          "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none",
                      )}
                    >
                      {row.cells.map((cell, cellIndex) => (
                        <td
                          key={`${row.index}-${cellIndex}`}
                          className="py-3 pr-4"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
