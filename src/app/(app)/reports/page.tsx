"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { cn } from "@/lib/utils";
import type { MonthlySummary, SpendByCategory } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SpendByCategoryChart } from "@/components/charts/spend-by-category-chart";
import { MonthlyTrendChart } from "@/components/charts/monthly-trend-chart";

export default function ReportsPage() {
  const formatCurrency = useFormatCurrency();
  const [spendByCategory, setSpendByCategory] = useState<SpendByCategory[]>([]);
  const [monthlySummary, setMonthlySummary] = useState<MonthlySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<SpendByCategory[]>("/reports/spend-by-category").then(setSpendByCategory),
      api.get<MonthlySummary[]>("/reports/monthly-summary").then(setMonthlySummary),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-muted-foreground">Loading...</p>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Reports</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Spend by category</CardTitle>
          </CardHeader>
          <CardContent>
            {spendByCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expenses yet.</p>
            ) : (
              <SpendByCategoryChart data={spendByCategory} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Income vs. expense</CardTitle>
          </CardHeader>
          <CardContent>
            {monthlySummary.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet.</p>
            ) : (
              <MonthlyTrendChart data={monthlySummary} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Monthly summary</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Income</TableHead>
                <TableHead className="text-right">Expense</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlySummary.map((m) => (
                <TableRow key={m.month}>
                  <TableCell>{m.month}</TableCell>
                  <TableCell className="text-right text-primary">{formatCurrency(m.income)}</TableCell>
                  <TableCell className="text-right text-destructive">{formatCurrency(m.expense)}</TableCell>
                  <TableCell
                    className={cn("text-right font-medium", m.net < 0 ? "text-destructive" : "text-primary")}
                  >
                    {formatCurrency(m.net)}
                  </TableCell>
                </TableRow>
              ))}
              {monthlySummary.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No data yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
