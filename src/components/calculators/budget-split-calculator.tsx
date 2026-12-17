"use client";

import { useMemo, useState } from "react";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const SLICES = [
  { key: "needs", label: "Needs", color: "var(--chart-1)" },
  { key: "wants", label: "Wants", color: "var(--chart-2)" },
  { key: "savings", label: "Savings", color: "var(--primary)" },
] as const;

export function BudgetSplitCalculator() {
  const formatCurrency = useFormatCurrency();
  const [income, setIncome] = useState("30000");
  const [needsPct, setNeedsPct] = useState("50");
  const [wantsPct, setWantsPct] = useState("30");
  const [savingsPct, setSavingsPct] = useState("20");

  function reset() {
    setNeedsPct("50");
    setWantsPct("30");
    setSavingsPct("20");
  }

  const totalPct = Number(needsPct) + Number(wantsPct) + Number(savingsPct);
  const incomeAmount = Number(income);

  const amounts = useMemo(
    () => ({
      needs: (incomeAmount * Number(needsPct)) / 100,
      wants: (incomeAmount * Number(wantsPct)) / 100,
      savings: (incomeAmount * Number(savingsPct)) / 100,
    }),
    [incomeAmount, needsPct, wantsPct, savingsPct]
  );

  const percentages = { needs: Number(needsPct), wants: Number(wantsPct), savings: Number(savingsPct) };
  const isValidIncome = incomeAmount > 0;
  const isBalanced = Math.abs(totalPct - 100) < 0.01;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:max-w-xs">
            <Label htmlFor="budget-income">Monthly income</Label>
            <Input id="budget-income" type="number" inputMode="decimal" min="0" step="0.01" value={income} onChange={(e) => setIncome(e.target.value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="needs-pct">Needs %</Label>
              <Input id="needs-pct" type="number" inputMode="numeric" min="0" max="100" value={needsPct} onChange={(e) => setNeedsPct(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="wants-pct">Wants %</Label>
              <Input id="wants-pct" type="number" inputMode="numeric" min="0" max="100" value={wantsPct} onChange={(e) => setWantsPct(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="savings-pct">Savings %</Label>
              <Input
                id="savings-pct"
                type="number"
                inputMode="numeric"
                min="0"
                max="100"
                value={savingsPct}
                onChange={(e) => setSavingsPct(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className={cn("text-sm", isBalanced ? "text-muted-foreground" : "text-destructive")}>
              {isBalanced ? "Adds up to 100%" : `Adds up to ${totalPct}% — should total 100%`}
            </p>
            <Button variant="ghost" size="sm" onClick={reset}>
              Reset to 50/30/20
            </Button>
          </div>
        </CardContent>
      </Card>

      {isValidIncome && (
        <>
          <Card>
            <CardContent className="flex flex-col gap-2">
              <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                {SLICES.map((slice) => (
                  <div
                    key={slice.key}
                    style={{ width: `${Math.max(0, percentages[slice.key])}%`, backgroundColor: slice.color }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                {SLICES.map((slice) => (
                  <span key={slice.key} className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
                    {slice.label} ({percentages[slice.key]}%)
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            {SLICES.map((slice) => (
              <Card key={slice.key}>
                <CardContent>
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
                    {slice.label}
                  </p>
                  <p className="text-2xl font-semibold">{formatCurrency(amounts[slice.key])}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
