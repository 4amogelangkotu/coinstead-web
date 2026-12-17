"use client";

import { useMemo, useState } from "react";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

function monthsUntil(targetDate: string): number {
  const target = new Date(targetDate);
  const now = new Date();
  return (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());
}

function defaultTargetDate(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export function SavingsGoalCalculator() {
  const formatCurrency = useFormatCurrency();
  const [goal, setGoal] = useState("100000");
  const [current, setCurrent] = useState("0");
  const [targetDate, setTargetDate] = useState(defaultTargetDate);
  const [rate, setRate] = useState("0");

  const result = useMemo(() => {
    const goalAmount = Number(goal);
    const currentAmount = Number(current);
    const annualRate = Number(rate);
    const months = monthsUntil(targetDate);

    if (!goalAmount || goalAmount <= 0 || Number.isNaN(currentAmount) || Number.isNaN(annualRate) || annualRate < 0) {
      return null;
    }
    if (months <= 0) {
      return { kind: "error", error: "Target date must be in the future." } as const;
    }

    const monthlyRate = annualRate / 100 / 12;
    const growthFactor = Math.pow(1 + monthlyRate, months);
    const monthlyContribution =
      monthlyRate === 0
        ? (goalAmount - currentAmount) / months
        : ((goalAmount - currentAmount * growthFactor) * monthlyRate) / (growthFactor - 1);

    if (monthlyContribution <= 0) {
      return { kind: "onTrack", months } as const;
    }

    const totalContributions = monthlyContribution * months;
    const interestEarned = goalAmount - currentAmount - totalContributions;

    return { kind: "result", months, monthlyContribution, totalContributions, interestEarned } as const;
  }, [goal, current, targetDate, rate]);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="goal-amount">Goal amount</Label>
            <Input id="goal-amount" type="number" inputMode="decimal" min="0" step="0.01" value={goal} onChange={(e) => setGoal(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="goal-current">Current savings</Label>
            <Input id="goal-current" type="number" inputMode="decimal" min="0" step="0.01" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="goal-date">Target date</Label>
            <Input id="goal-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="goal-rate">Expected annual return (%)</Label>
            <Input id="goal-rate" type="number" inputMode="decimal" min="0" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {result?.kind === "error" && <p className="text-sm text-destructive">{result.error}</p>}

      {result?.kind === "onTrack" && (
        <Card>
          <CardContent>
            <p className="font-medium text-primary">You&apos;re already on track to reach this goal.</p>
            <p className="text-sm text-muted-foreground">
              Your current savings alone will reach the goal within {result.months} month{result.months === 1 ? "" : "s"}, with no
              extra monthly contribution needed.
            </p>
          </CardContent>
        </Card>
      )}

      {result?.kind === "result" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent>
              <p className="text-sm text-muted-foreground">Monthly contribution needed</p>
              <p className="text-2xl font-semibold text-primary">{formatCurrency(result.monthlyContribution)}</p>
              <p className="text-sm text-muted-foreground">
                over {result.months} month{result.months === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <p className="text-sm text-muted-foreground">Total you&apos;ll contribute</p>
              <p className="text-2xl font-semibold">{formatCurrency(result.totalContributions)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <p className="text-sm text-muted-foreground">Interest/growth earned</p>
              <p className="text-2xl font-semibold text-primary">{formatCurrency(Math.max(0, result.interestEarned))}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
