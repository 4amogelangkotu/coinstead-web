"use client";

import { useFormatCurrency } from "@/hooks/use-format-currency";
import type { MonthlySummary } from "@/lib/types";

function monthLabel(month: string) {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString(undefined, { month: "short" });
}

export function MonthlyTrendChart({ data }: { data: MonthlySummary[] }) {
  const formatCurrency = useFormatCurrency();
  const maxValue = Math.max(1, ...data.flatMap((m) => [m.income, m.expense]));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-primary" />
          Income
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-destructive" />
          Expense
        </span>
      </div>

      <div className="flex h-40 items-end gap-3 overflow-x-auto pb-1">
        {data.map((m) => (
          <div key={m.month} className="flex min-w-10 flex-1 flex-col items-center gap-1.5">
            <div className="flex h-32 w-full items-end justify-center gap-1">
              <div className="flex h-full w-3 items-end">
                <div
                  className="w-full rounded-t-sm bg-primary transition-all"
                  style={{ height: `${Math.max(2, (m.income / maxValue) * 100)}%` }}
                  title={`${monthLabel(m.month)} income: ${formatCurrency(m.income)}`}
                />
              </div>
              <div className="flex h-full w-3 items-end">
                <div
                  className="w-full rounded-t-sm bg-destructive transition-all"
                  style={{ height: `${Math.max(2, (m.expense / maxValue) * 100)}%` }}
                  title={`${monthLabel(m.month)} expense: ${formatCurrency(m.expense)}`}
                />
              </div>
            </div>
            <span className="text-xs text-muted-foreground">{monthLabel(m.month)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
