"use client";

import { useFormatCurrency } from "@/hooks/use-format-currency";
import type { SpendByCategory } from "@/lib/types";

// Fixed categorical hue order (validated for CVD-safe adjacent contrast) —
// assigned by rank, never cycled past 8; anything past the 7th category folds
// into "Other" rather than reusing a hue.
const CATEGORY_COLOR_VARS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
];

const MAX_SLOTS = 8;

export function SpendByCategoryChart({ data }: { data: SpendByCategory[] }) {
  const formatCurrency = useFormatCurrency();
  const sorted = [...data].sort((a, b) => b.total - a.total);
  const top = sorted.slice(0, MAX_SLOTS - 1);
  const rest = sorted.slice(MAX_SLOTS - 1);
  const otherTotal = rest.reduce((sum, s) => sum + s.total, 0);

  const rows = rest.length > 0 ? [...top, { categoryId: null, categoryName: "Other", total: otherTotal }] : top;
  const maxValue = Math.max(1, ...rows.map((r) => r.total));

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, index) => (
        <div key={row.categoryId ?? row.categoryName} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: CATEGORY_COLOR_VARS[index] }}
              />
              <span className="truncate">{row.categoryName}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-foreground">{formatCurrency(row.total)}</span>
          </div>
          <div className="h-2.5 rounded-full bg-muted">
            <div
              className="h-2.5 rounded-full transition-all"
              style={{
                width: `${Math.max(3, (row.total / maxValue) * 100)}%`,
                backgroundColor: CATEGORY_COLOR_VARS[index],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
