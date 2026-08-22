"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { budgetIndicatorClass, formatDate } from "@/lib/format";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { cn } from "@/lib/utils";
import type { Budget, BudgetPeriod, Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PaginationControls } from "@/components/pagination-controls";
import { usePagination } from "@/hooks/use-pagination";

const PERIODS: BudgetPeriod[] = ["WEEKLY", "MONTHLY", "YEARLY"];

export default function BudgetsPage() {
  const formatCurrency = useFormatCurrency();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const pagination = usePagination(budgets, 9);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState<BudgetPeriod>("MONTHLY");

  function categoryName(id: string) {
    return categories.find((c) => c.id === id)?.name ?? "Category";
  }

  function loadBudgets() {
    return api.get<Budget[]>("/budgets").then(setBudgets);
  }

  useEffect(() => {
    Promise.all([loadBudgets(), api.get<Category[]>("/categories").then(setCategories)])
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load budgets"))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/budgets", { categoryId, amount: Number(amount), period });
      setAmount("");
      setOpen(false);
      await loadBudgets();
      toast.success("Budget created");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to create budget");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/budgets/${id}`);
      await loadBudgets();
      toast.success("Budget deleted");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete budget");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Budgets</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button disabled={categories.length === 0} />}>New budget</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New budget</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label>Category</Label>
                <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? "")} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category">
                      {(value: string | null) => (value ? categoryName(value) : "Select category")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Period</Label>
                <Select value={period} onValueChange={(v) => setPeriod(v as BudgetPeriod)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PERIODS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={submitting || !categoryId}>
                  {submitting ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : budgets.length === 0 ? (
        <p className="text-muted-foreground">No budgets yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagination.pageItems.map((budget) => (
            <Card key={budget.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{budget.category?.name ?? categoryName(budget.categoryId)}</span>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(budget.id)}>
                    Delete
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Progress
                  value={Math.min(budget.percentUsed, 100)}
                  indicatorClassName={budgetIndicatorClass(budget.percentUsed)}
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{formatCurrency(budget.spent)} spent</span>
                  <span>{formatCurrency(budget.amount)} budget</span>
                </div>
                <p className={cn("text-sm", budget.remaining < 0 ? "text-destructive" : "text-muted-foreground")}>
                  {budget.period.charAt(0) + budget.period.slice(1).toLowerCase()} ·{" "}
                  {budget.remaining >= 0
                    ? `${formatCurrency(budget.remaining)} remaining`
                    : `${formatCurrency(Math.abs(budget.remaining))} over budget`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(budget.currentPeriod.start)} –{" "}
                  {formatDate(new Date(new Date(budget.currentPeriod.end).getTime() - 86400000).toISOString())}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <PaginationControls
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        pageSize={pagination.pageSize}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
        pageSizeOptions={[9, 18, 36]}
      />
    </div>
  );
}
