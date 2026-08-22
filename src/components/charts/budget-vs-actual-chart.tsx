"use client";

import { useFormatCurrency } from "@/hooks/use-format-currency";
import { budgetIndicatorClass } from "@/lib/format";
import type { Budget } from "@/lib/types";

export function BudgetVsActualChart({ data }: { data: Budget[] }) {
  const formatCurrency = useFormatCurrency();
  const sorted = [...data].sort((a, b) => b.percentUsed - a.percentUsed);

  return (
    <div className="flex flex-col gap-3">
      {sorted.map((budget) => (
        <div key={budget.id} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="truncate">{budget.category?.name ?? "Category"}</span>
            <span className="shrink-0 font-medium tabular-nums text-foreground">
              {formatCurrency(budget.spent)} / {formatCurrency(budget.amount)}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-muted">
            <div
              className={`h-2.5 rounded-full transition-all ${budgetIndicatorClass(budget.percentUsed)}`}
              style={{ width: `${Math.min(100, Math.max(3, budget.percentUsed))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
