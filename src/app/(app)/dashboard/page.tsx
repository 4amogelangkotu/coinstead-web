"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { formatCurrency, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import type { Account, Budget, TransactionPage } from "@/lib/types";

export default function DashboardPage() {
  const [netWorth, setNetWorth] = useState<number | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [recent, setRecent] = useState<TransactionPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<{ netWorth: number }>("/reports/net-worth"),
      api.get<Account[]>("/accounts"),
      api.get<Budget[]>("/budgets"),
      api.get<TransactionPage>("/transactions?pageSize=5"),
    ])
      .then(([netWorthRes, accountsRes, budgetsRes, transactionsRes]) => {
        setNetWorth(netWorthRes.netWorth);
        setAccounts(accountsRes);
        setBudgets(budgetsRes);
        setRecent(transactionsRes);
      })
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-muted-foreground">Loading...</p>;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Net worth</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{netWorth !== null ? formatCurrency(netWorth) : "-"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{accounts.length}</p>
            <Link href="/accounts" className="text-sm underline text-muted-foreground">
              View accounts
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Active budgets</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{budgets.length}</p>
            <Link href="/budgets" className="text-sm underline text-muted-foreground">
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
            {budgets.length === 0 && <p className="text-sm text-muted-foreground">No budgets yet.</p>}
            {budgets.map((budget) => (
              <div key={budget.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{budget.category?.name ?? "Category"}</span>
                  <span className="text-muted-foreground">
                    {formatCurrency(budget.spent)} / {formatCurrency(budget.amount)}
                  </span>
                </div>
                <Progress value={Math.min(budget.percentUsed, 100)} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent transactions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {recent?.items.length === 0 && <p className="text-sm text-muted-foreground">No transactions yet.</p>}
            {recent?.items.map((t) => (
              <div key={t.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{t.description || "-"}</p>
                  <p className="text-muted-foreground">{formatDate(t.date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={t.type === "EXPENSE" ? "destructive" : "secondary"}>{t.type}</Badge>
                  <span>{formatCurrency(t.amount)}</span>
                </div>
              </div>
            ))}
            <Link href="/transactions" className="text-sm underline text-muted-foreground">
              View all transactions
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
