"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import type { MonthlySummary } from "@/lib/types";
import { cn } from "@/lib/utils";

function monthDate(month: string) {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1);
}

const shortMonth = (month: string) => monthDate(month).toLocaleDateString(undefined, { month: "short" });
const longMonth = (month: string) => monthDate(month).toLocaleDateString(undefined, { month: "long", year: "numeric" });

// Values used to live only in hover tooltips, which touch screens and screen readers miss.
// Now one month's figures are always shown above the bars (the latest month to start with).
// Each month is a radio button: tap it, or use the arrow keys, to show that month, and
// screen readers hear its figures in its name.
export function MonthlyTrendChart({ data }: { data: MonthlySummary[] }) {
  const formatCurrency = useFormatCurrency();
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const maxValue = Math.max(1, ...data.flatMap((m) => [m.income, m.expense]));
  const selectedIndex = Math.max(
    0,
    selectedMonth ? data.findIndex((m) => m.month === selectedMonth) : data.length - 1
  );
  const selected = data[selectedIndex];

  const describe = (m: MonthlySummary) =>
    `${longMonth(m.month)}: ${formatCurrency(m.income)} in, ${formatCurrency(m.expense)} out, net ${formatCurrency(m.net)}`;

  function select(index: number) {
    const m = data[index];
    if (!m) return;
    setSelectedMonth(m.month);
    buttons.current[index]?.focus();
  }

  function onKeyDown(e: KeyboardEvent) {
    const moves: Record<string, number> = {
      ArrowLeft: selectedIndex - 1,
      ArrowUp: selectedIndex - 1,
      ArrowRight: selectedIndex + 1,
      ArrowDown: selectedIndex + 1,
      Home: 0,
      End: data.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    select(Math.min(data.length - 1, Math.max(0, moves[e.key])));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-primary" />
          Income
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-destructive" />
          Expense
        </span>
      </div>

      {selected && (
        <dl className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm" aria-hidden>
          <dt className="font-medium">{longMonth(selected.month)}</dt>
          <dd className="flex gap-1">
            <span className="text-muted-foreground">In</span>
            <span className="font-medium tabular-nums text-primary">{formatCurrency(selected.income)}</span>
          </dd>
          <dd className="flex gap-1">
            <span className="text-muted-foreground">Out</span>
            <span className="font-medium tabular-nums text-destructive">{formatCurrency(selected.expense)}</span>
          </dd>
          <dd className="flex gap-1">
            <span className="text-muted-foreground">Net</span>
            <span className={cn("font-medium tabular-nums", selected.net < 0 && "text-destructive")}>
              {formatCurrency(selected.net)}
            </span>
          </dd>
        </dl>
      )}

      <div
        role="radiogroup"
        aria-label="Income and expenses by month"
        onKeyDown={onKeyDown}
        className="flex h-40 items-end gap-1 overflow-x-auto pb-1"
      >
        {data.map((m, index) => {
          const isSelected = index === selectedIndex;
          return (
            <button
              key={m.month}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={describe(m)}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => select(index)}
              className={cn(
                "flex h-full min-w-11 flex-1 flex-col items-center justify-end gap-1.5 rounded-md pt-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                isSelected ? "bg-muted" : "hover:bg-muted/50"
              )}
            >
              <span className="flex h-32 w-full items-end justify-center gap-1" aria-hidden>
                <span className="flex h-full w-3 items-end">
                  <span
                    className="w-full rounded-t-sm bg-primary transition-all"
                    style={{ height: `${Math.max(2, (m.income / maxValue) * 100)}%` }}
                  />
                </span>
                <span className="flex h-full w-3 items-end">
                  <span
                    className="w-full rounded-t-sm bg-destructive transition-all"
                    style={{ height: `${Math.max(2, (m.expense / maxValue) * 100)}%` }}
                  />
                </span>
              </span>
              <span className={cn("text-xs", isSelected ? "font-medium text-foreground" : "text-muted-foreground")} aria-hidden>
                {shortMonth(m.month)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
