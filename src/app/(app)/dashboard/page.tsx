"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { formatDate, budgetIndicatorClass, financialMonthKey } from "@/lib/format";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { useAuth } from "@/context/auth-context";
import { LoadingState } from "@/components/loading-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Amount } from "@/components/amount";
import { TransactionTypeIcon } from "@/components/transaction-type-icon";
import type { Account, Budget, MonthlySummary, NetWorth, TransactionPage } from "@/lib/types";

export default function DashboardPage() {
  const formatCurrency = useFormatCurrency();
  const { user } = useAuth();
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [recent, setRecent] = useState<TransactionPage | null>(null);
  const [thisMonth, setThisMonth] = useState<MonthlySummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<NetWorth>("/reports/net-worth"),
      api.get<Account[]>("/accounts"),
      api.get<Budget[]>("/budgets"),
      api.get<TransactionPage>("/transactions?pageSize=5"),
      api.get<MonthlySummary[]>("/reports/monthly-summary"),
    ])
      .then(([netWorthRes, accountsRes, budgetsRes, transactionsRes, monthlyRes]) => {
        setNetWorth(netWorthRes);
        setAccounts(accountsRes);
        setBudgets(budgetsRes);
        setRecent(transactionsRes);
        const currentMonthKey = financialMonthKey(new Date(), user?.budgetCycleStartDay ?? 1);
        setThisMonth(monthlyRes.find((m) => m.month === currentMonthKey) ?? null);
      })
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, [user?.budgetCycleStartDay]);

  if (loading) return <LoadingState variant="cards" />;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Wallet className="size-3.5" />
              </span>
              Net worth
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{netWorth ? formatCurrency(netWorth.netWorth) : "-"}</p>
            {netWorth && netWorth.totalLiabilities > 0 && (
              <p className="text-sm text-muted-foreground">
                {formatCurrency(netWorth.totalAssets)} assets − {formatCurrency(netWorth.totalLiabilities)} owed
              </p>
            )}
            <Link href="/accounts" className="text-sm text-muted-foreground underline">
              {accounts.length} account{accounts.length === 1 ? "" : "s"}
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ArrowUpRight className="size-3.5" />
              </span>
              Income this month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-primary">{formatCurrency(thisMonth?.income ?? 0)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="flex size-7 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <ArrowDownLeft className="size-3.5" />
              </span>
              Spent this month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-destructive">{formatCurrency(thisMonth?.expense ?? 0)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                <PiggyBank className="size-3.5" />
              </span>
              Active budgets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{budgets.length}</p>
            <Link href="/budgets" className="text-sm text-muted-foreground underline">
              View budgets
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Budget progress</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {budgets.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No budgets yet.{" "}
                <Link href="/budgets" className="underline">
                  Create one
                </Link>
              </p>
            )}
            {budgets.map((budget) => (
              <div key={budget.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{budget.name}</span>
                  <span className="text-muted-foreground">
                    {formatCurrency(budget.spent)} / {formatCurrency(budget.amount)}
                  </span>
                </div>
                <Progress
                  aria-label={`${budget.name} budget`}
                  getAriaValueText={() => `${formatCurrency(budget.spent)} of ${formatCurrency(budget.amount)} spent`}
                  value={Math.min(budget.percentUsed, 100)}
                  indicatorClassName={budgetIndicatorClass(budget.percentUsed)}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent transactions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {recent?.items.length === 0 && <p className="text-sm text-muted-foreground">No transactions yet.</p>}
            {recent?.items.map((t) => (
              <div key={t.id} className="flex items-center gap-3 py-1.5">
                <TransactionTypeIcon type={t.type} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.description || "-"}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(t.date)}</p>
                </div>
                <Amount value={t.amount} type={t.type} transferDirection={t.transferDirection} />
              </div>
            ))}
            <Link href="/transactions" className="mt-2 text-sm text-muted-foreground underline">
              View all transactions
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
