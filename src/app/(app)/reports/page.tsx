"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { cn } from "@/lib/utils";
import type { Account, Budget, MonthlySummary, SpendByCategory } from "@/lib/types";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MobileList, MobileListRow } from "@/components/mobile-list";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SpendByCategoryChart } from "@/components/charts/spend-by-category-chart";
import { MonthlyTrendChart } from "@/components/charts/monthly-trend-chart";
import { BudgetVsActualChart } from "@/components/charts/budget-vs-actual-chart";

export default function ReportsPage() {
  const formatCurrency = useFormatCurrency();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [spendByCategory, setSpendByCategory] = useState<SpendByCategory[]>([]);
  const [monthlySummary, setMonthlySummary] = useState<MonthlySummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterAccountId, setFilterAccountId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const hasActiveFilters = !!filterAccountId || !!dateFrom || !!dateTo;

  function accountName(id: string) {
    return accounts.find((a) => a.id === id)?.name ?? "-";
  }

  function loadFilteredReports() {
    const params = new URLSearchParams();
    if (filterAccountId) params.set("accountId", filterAccountId);
    if (dateFrom) params.set("from", new Date(`${dateFrom}T00:00:00.000`).toISOString());
    if (dateTo) params.set("to", new Date(`${dateTo}T23:59:59.999`).toISOString());
    const qs = params.toString();

    return Promise.all([
      api.get<SpendByCategory[]>(`/reports/spend-by-category?${qs}`).then(setSpendByCategory),
      api.get<MonthlySummary[]>(`/reports/monthly-summary?${qs}`).then(setMonthlySummary),
    ]);
  }

  function clearFilters() {
    setFilterAccountId("");
    setDateFrom("");
    setDateTo("");
  }

  useEffect(() => {
    Promise.all([
      api.get<Account[]>("/accounts").then(setAccounts),
      api.get<Budget[]>("/budgets").then(setBudgets),
      loadFilteredReports(),
    ])
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load reports"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loading) return;
    loadFilteredReports().catch((err) =>
      toast.error(err instanceof ApiClientError ? err.message : "Failed to load reports")
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterAccountId, dateFrom, dateTo]);

  if (loading) return <LoadingState />;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Reports</h1>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Select
          value={filterAccountId}
          onValueChange={(v) => setFilterAccountId(v ?? "")}
        >
          <SelectTrigger size="sm" className="sm:w-48">
            <SelectValue>{(value: string | null) => (value ? accountName(value) : "All accounts")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All accounts</SelectItem>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          aria-label="From date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="sm:w-40"
        />
        <Input
          type="date"
          aria-label="To date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="sm:w-40"
        />
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Spend by category</CardTitle>
          </CardHeader>
          <CardContent>
            {spendByCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expenses in this range.</p>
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
              <p className="text-sm text-muted-foreground">No data in this range.</p>
            ) : (
              <MonthlyTrendChart data={monthlySummary} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Budget vs. actual</CardTitle>
          <CardDescription>
            Each budget&apos;s current period, regardless of the filters above — budgets aren&apos;t tied to one
            account and always track their own live cycle.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {budgets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No budgets yet.</p>
          ) : (
            <BudgetVsActualChart data={budgets} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Monthly summary</CardTitle>
        </CardHeader>
        <CardContent>
          <MobileList label="Monthly summary" empty="No data in this range.">
            {monthlySummary.map((m) => (
              <MobileListRow
                key={m.month}
                title={m.month}
                trailing={
                  <span className={cn("font-medium tabular-nums", m.net < 0 ? "text-destructive" : "text-primary")}>
                    {formatCurrency(m.net)}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">net</span>
                  </span>
                }
              >
                <div className="flex justify-between gap-3 text-sm tabular-nums">
                  <span className="text-primary">{formatCurrency(m.income)} in</span>
                  <span className="text-destructive">{formatCurrency(m.expense)} out</span>
                </div>
              </MobileListRow>
            ))}
          </MobileList>
          <div className="hidden md:block">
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
                      No data in this range.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
