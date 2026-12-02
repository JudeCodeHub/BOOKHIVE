"use client";

import { useTranslations } from "next-intl";
import { HexLoader } from "@/components/brand/hex-loader";

/**
 * The plain-HTML half of the reports UI: a headline number and two tables.
 *
 * These used to live in charts.tsx, which imports Recharts at the top. That made every page
 * touching this file pull in the whole charting library — including the stock-take page, which
 * only wants DataTable and is used on a phone while walking the shelves with a scanner. Keeping
 * the table markup in its own file means a page pays for Recharts only if it draws a chart
 * (checklist step 389).
 */

/** A headline number: label, value, optional note. */
export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="grid gap-1 rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-heading text-2xl font-semibold tabular-nums">{value}</p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

/** The chart's numbers as a table, folded away until asked for. */
export function NumbersTable({
  headers,
  rows,
  numeric,
}: {
  headers: string[];
  rows: (string | number)[][];
  /** Which columns are numbers (right-aligned) */
  numeric: boolean[];
}) {
  const t = useTranslations("Reports");
  return (
    <details className="group rounded-md border">
      <summary className="cursor-pointer px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
        {t("showNumbers")}
      </summary>
      <div className="max-h-96 overflow-auto border-t">
        <DataTable headers={headers} rows={rows} numeric={numeric} />
      </div>
    </details>
  );
}

export function DataTable({
  headers,
  rows,
  numeric,
}: {
  headers: string[];
  rows: (string | number)[][];
  numeric: boolean[];
}) {
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 bg-muted">
        <tr>
          {headers.map((h, i) => (
            <th
              key={h}
              scope="col"
              className={`px-3 py-2 font-medium ${numeric[i] ? "text-right" : "text-left"}`}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r} className="border-t">
            {row.map((cell, i) => (
              <td key={i} className={`px-3 py-1.5 ${numeric[i] ? "text-right tabular-nums" : ""}`}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Stand-in while a chart's code is still downloading (checklist step 389). It reserves the
 * chart's height so the page doesn't jump when the real thing arrives, and it lives here rather
 * than in charts.tsx so that asking for the placeholder doesn't drag in Recharts.
 */
export function ChartSkeleton({ height = 260 }: { height?: number }) {
  const t = useTranslations("Common");
  return (
    <div
      className="flex w-full items-center justify-center rounded-lg border border-dashed"
      style={{ height }}
    >
      <HexLoader label={t("loading")} />
    </div>
  );
}
