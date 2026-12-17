"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { budgetIndicatorClass, formatDate } from "@/lib/format";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { cn } from "@/lib/utils";
import type { Budget, BudgetPeriod, Category } from "@/lib/types";
import { removeWithUndo } from "@/lib/undo-delete";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { amountError, requiredError, useFormErrors } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PaginationControls } from "@/components/pagination-controls";
import { usePagination } from "@/hooks/use-pagination";

const PERIODS: BudgetPeriod[] = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY", "CUSTOM"];

const PERIOD_LABELS: Record<BudgetPeriod, string> = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
  CUSTOM: "Custom (event / date range)",
};

// YYYY-MM-DD in the browser's own time zone, for <input type="date">. Custom
// budget dates are saved as local midnight / end of day, so reading them back
// with toISOString() would show the previous day east of UTC (and moving it
// back a day on every save).
function localDateInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function today() {
  return localDateInput(new Date());
}

export default function BudgetsPage() {
  const formatCurrency = useFormatCurrency();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({
    name: "budget-name",
    categories: "budget-categories",
    amount: "amount",
    customStart: "custom-start",
    customEnd: "custom-end",
  });
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState<BudgetPeriod>("MONTHLY");
  const [customStart, setCustomStart] = useState(today());
  const [customEnd, setCustomEnd] = useState(today());

  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");
  const sortedBudgets = [...budgets].sort((a, b) => b.percentUsed - a.percentUsed);
  const pagination = usePagination(sortedBudgets, 9);

  const totalBudgeted = budgets.reduce((sum, b) => sum + Number(b.amount), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);

  // A category can only belong to one budget at a time — categories already
  // claimed by another budget are shown disabled in the picker rather than
  // hidden, so it's clear why they're unavailable.
  const categoryOwner = new Map<string, string>();
  for (const b of budgets) {
    if (editingBudget && b.id === editingBudget.id) continue;
    for (const c of b.categories) categoryOwner.set(c.id, b.name);
  }

  function loadBudgets() {
    return api.get<Budget[]>("/budgets").then(setBudgets);
  }

  useEffect(() => {
    Promise.all([loadBudgets(), api.get<Category[]>("/categories").then(setCategories)])
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load budgets"))
      .finally(() => setLoading(false));
  }, []);

  function openCreateDialog() {
    setEditingBudget(null);
    setName("");
    setDescription("");
    setCategoryIds([]);
    setAmount("");
    setPeriod("MONTHLY");
    setCustomStart(today());
    setCustomEnd(today());
    errors.reset();
    setOpen(true);
  }

  function openEditDialog(budget: Budget) {
    setEditingBudget(budget);
    setName(budget.name);
    setDescription(budget.description ?? "");
    setCategoryIds(budget.categories.map((c) => c.id));
    setAmount(budget.amount);
    setPeriod(budget.period);
    setCustomStart(localDateInput(new Date(budget.startDate)));
    setCustomEnd(budget.endDate ? localDateInput(new Date(budget.endDate)) : today());
    errors.reset();
    setOpen(true);
  }

  function toggleCategory(id: string, checked: boolean) {
    setCategoryIds((prev) => (checked ? [...prev, id] : prev.filter((c) => c !== id)));
    errors.clear("categories");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = errors.report({
      name: requiredError(name, "Enter a name for the budget."),
      categories: categoryIds.length > 0 ? undefined : "Choose at least one category.",
      amount: amountError(amount),
      ...(isCustom && {
        customStart: customStart ? undefined : "Choose a start date.",
        customEnd: !customEnd
          ? "Choose an end date."
          : customEnd < customStart
            ? "Choose an end date on or after the start date."
            : undefined,
      }),
    });
    if (invalid) return;

    setSubmitting(true);
    try {
      if (editingBudget) {
        await api.patch(`/budgets/${editingBudget.id}`, {
          name,
          description: description.trim() || null,
          categoryIds,
          amount: Number(amount),
          period,
          startDate: period === "CUSTOM" ? new Date(`${customStart}T00:00:00.000`).toISOString() : undefined,
          endDate: period === "CUSTOM" ? new Date(`${customEnd}T23:59:59.999`).toISOString() : undefined,
        });
        toast.success("Budget updated");
      } else {
        await api.post("/budgets", {
          name,
          description: description.trim() || undefined,
          categoryIds,
          amount: Number(amount),
          period,
          startDate: period === "CUSTOM" ? new Date(`${customStart}T00:00:00.000`).toISOString() : undefined,
          endDate: period === "CUSTOM" ? new Date(`${customEnd}T23:59:59.999`).toISOString() : undefined,
        });
        toast.success("Budget created");
      }
      setOpen(false);
      await loadBudgets();
    } catch (err) {
      // 409: a chosen category already belongs to another budget.
      if (err instanceof ApiClientError && err.status === 409) errors.report({ categories: `${err.message}.` });
      else
        errors.setFormError(
          err instanceof ApiClientError ? err.message : "Couldn't save the budget. Check your connection and try again."
        );
    } finally {
      setSubmitting(false);
    }
  }

  function handleDelete(budget: Budget) {
    removeWithUndo(budget, setBudgets, {
      message: `${budget.name} deleted`,
      commit: () => api.delete(`/budgets/${budget.id}`),
      errorMessage: "Failed to delete budget",
    });
  }

  const isCustom = period === "CUSTOM";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Budgets</h1>
        <Button disabled={expenseCategories.length === 0} onClick={openCreateDialog}>
          New budget
        </Button>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setEditingBudget(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingBudget ? "Edit budget" : "New budget"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="budget-name">Name</Label>
                <Input
                  {...errors.fieldProps("name")}
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    errors.clear("name");
                  }}
                  placeholder="e.g. Household, Summer trip"
                />
                <FieldError fieldId="budget-name">{errors.fieldErrors.name}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="budget-description">Description (optional)</Label>
                <Input
                  id="budget-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="A note about what this covers"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label id="budget-categories-label">Categories</Label>
                <div
                  role="group"
                  aria-labelledby="budget-categories-label"
                  {...errors.fieldProps("categories")}
                  tabIndex={-1}
                  className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-lg border p-2 aria-invalid:border-destructive"
                >
                  {expenseCategories.map((c) => {
                    const ownerName = categoryOwner.get(c.id);
                    return (
                      <label
                        key={c.id}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                          ownerName ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-muted"
                        )}
                      >
                        <Checkbox
                          checked={categoryIds.includes(c.id)}
                          disabled={!!ownerName}
                          onCheckedChange={(checked) => toggleCategory(c.id, checked === true)}
                        />
                        <span className="flex-1">{c.name}</span>
                        {ownerName && <span className="text-xs text-muted-foreground">in &quot;{ownerName}&quot;</span>}
                      </label>
                    );
                  })}
                  {expenseCategories.length === 0 && (
                    <p className="px-2 py-1.5 text-sm text-muted-foreground">No expense categories yet.</p>
                  )}
                </div>
                <FieldError fieldId="budget-categories">{errors.fieldErrors.categories}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="amount">Amount</Label>
                <Input
                  {...errors.fieldProps("amount")}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    errors.clear("amount");
                  }}
                />
                <FieldError fieldId="amount">{errors.fieldErrors.amount}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="budget-period">Period</Label>
                <Select value={period} onValueChange={(v) => setPeriod(v as BudgetPeriod)}>
                  <SelectTrigger id="budget-period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PERIODS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {PERIOD_LABELS[p]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isCustom && (
                  <p className="text-xs text-muted-foreground">
                    A one-off budget for a specific date range — a weekend trip, a birthday, an event — instead of a
                    recurring cycle.
                  </p>
                )}
              </div>
              {isCustom && (
                <div className="flex gap-3">
                  <div className="flex flex-1 flex-col gap-2">
                    <Label htmlFor="custom-start">Start date</Label>
                    <Input
                      {...errors.fieldProps("customStart")}
                      type="date"
                      required
                      disabled={!!editingBudget}
                      value={customStart}
                      onChange={(e) => {
                        setCustomStart(e.target.value);
                        errors.clear("customStart");
                      }}
                    />
                    <FieldError fieldId="custom-start">{errors.fieldErrors.customStart}</FieldError>
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <Label htmlFor="custom-end">End date</Label>
                    <Input
                      {...errors.fieldProps("customEnd")}
                      type="date"
                      required
                      min={customStart}
                      value={customEnd}
                      onChange={(e) => {
                        setCustomEnd(e.target.value);
                        errors.clear("customEnd");
                      }}
                    />
                    <FieldError fieldId="custom-end">{errors.fieldErrors.customEnd}</FieldError>
                  </div>
                </div>
              )}
              <FormError>{errors.formError}</FormError>
              <DialogFooter>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : editingBudget ? "Save changes" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!loading && budgets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Totals</CardTitle>
            <CardDescription>Across all {budgets.length} budget{budgets.length === 1 ? "" : "s"}, each in its own current period.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Budgeted</p>
              <p className="text-xl font-semibold">{formatCurrency(totalBudgeted)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Spent</p>
              <p className="text-xl font-semibold text-destructive">{formatCurrency(totalSpent)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Remaining</p>
              <p className={cn("text-xl font-semibold", totalBudgeted - totalSpent < 0 ? "text-destructive" : "text-primary")}>
                {formatCurrency(totalBudgeted - totalSpent)}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <LoadingState variant="cards" />
      ) : budgets.length === 0 ? (
        <p className="text-muted-foreground">No budgets yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagination.pageItems.map((budget) => (
            <Card key={budget.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{budget.name}</span>
                  <div className="flex items-center">
                    <Button variant="ghost" size="sm" aria-label={`Edit ${budget.name}`} onClick={() => openEditDialog(budget)}>
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" aria-label={`Delete ${budget.name}`} onClick={() => handleDelete(budget)}>
                      Delete
                    </Button>
                  </div>
                </CardTitle>
                <CardDescription className="flex flex-col gap-0.5">
                  <span>{budget.categories.map((c) => c.name).join(", ")}</span>
                  {budget.description && <span>{budget.description}</span>}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Progress
                  aria-label={`${budget.name} budget`}
                  getAriaValueText={() => `${formatCurrency(budget.spent)} of ${formatCurrency(budget.amount)} spent`}
                  value={Math.min(budget.percentUsed, 100)}
                  indicatorClassName={budgetIndicatorClass(budget.percentUsed)}
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{formatCurrency(budget.spent)} spent</span>
                  <span>{formatCurrency(budget.amount)} budget</span>
                </div>
                <p className={cn("text-sm", budget.remaining < 0 ? "text-destructive" : "text-muted-foreground")}>
                  {budget.period === "CUSTOM" ? "Custom" : PERIOD_LABELS[budget.period]} ·{" "}
                  {!budget.started
                    ? `Starts ${formatDate(budget.startDate)}`
                    : budget.remaining >= 0
                      ? `${formatCurrency(budget.remaining)} remaining`
                      : `${formatCurrency(Math.abs(budget.remaining))} over budget`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(budget.currentPeriod.start)} –{" "}
                  {formatDate(
                    budget.period === "CUSTOM"
                      ? budget.currentPeriod.end
                      : new Date(new Date(budget.currentPeriod.end).getTime() - 86400000).toISOString()
                  )}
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
