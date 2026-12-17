"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Account, SavingsGoal } from "@/lib/types";
import { removeWithUndo } from "@/lib/undo-delete";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { amountError, requiredError, useFormErrors } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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

export default function SavingsPage() {
  const formatCurrency = useFormatCurrency();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const pagination = usePagination(goals, 9);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({ name: "goal-name", account: "goal-account", allocated: "goal-allocation", target: "goal-amount" });
  const allocationErrors = useFormErrors({ allocation: "allocation" });

  const [accountId, setAccountId] = useState("");
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [allocatedAmount, setAllocatedAmount] = useState("");

  // The goal whose allocation is being edited, and the amount typed for it.
  const [allocating, setAllocating] = useState<SavingsGoal | null>(null);
  const [allocationInput, setAllocationInput] = useState("");

  function accountName(id: string) {
    return accounts.find((a) => a.id === id)?.name ?? "-";
  }

  function loadGoals() {
    return api.get<SavingsGoal[]>("/savings-goals").then(setGoals);
  }

  useEffect(() => {
    Promise.all([loadGoals(), api.get<Account[]>("/accounts").then(setAccounts)])
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load savings goals"))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const invalid = errors.report({
      name: requiredError(name, "Enter a name for the goal."),
      account: accountId ? undefined : "Choose the account the money is saved in.",
      allocated: amountError(allocatedAmount, { optional: true, allowZero: true }),
      target: amountError(targetAmount),
    });
    if (invalid) return;
    setSubmitting(true);
    try {
      await api.post("/savings-goals", {
        accountId,
        name,
        targetAmount: Number(targetAmount),
        targetDate: targetDate ? new Date(targetDate).toISOString() : undefined,
        allocatedAmount: allocatedAmount ? Number(allocatedAmount) : undefined,
      });
      setName("");
      setTargetAmount("");
      setTargetDate("");
      setAllocatedAmount("");
      setOpen(false);
      await loadGoals();
      toast.success("Savings goal created");
    } catch (err) {
      errors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't create the goal. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function openAllocate(goal: SavingsGoal) {
    allocationErrors.reset();
    setAllocating(goal);
    setAllocationInput(goal.allocatedAmount === null ? "" : String(goal.allocatedAmount));
  }

  async function handleAllocate(e: FormEvent) {
    e.preventDefault();
    if (!allocating) return;
    if (allocationErrors.report({ allocation: amountError(allocationInput, { optional: true, allowZero: true }) })) return;
    setSubmitting(true);
    try {
      // Blank clears it: the goal goes back to counting what's left on the account.
      await api.patch(`/savings-goals/${allocating.id}`, {
        allocatedAmount: allocationInput === "" ? null : Number(allocationInput),
      });
      setAllocating(null);
      await loadGoals();
      toast.success("Allocation saved");
    } catch (err) {
      allocationErrors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't save the amount. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleDelete(goal: SavingsGoal) {
    removeWithUndo(goal, setGoals, {
      message: `${goal.name} deleted`,
      commit: () => api.delete(`/savings-goals/${goal.id}`),
      errorMessage: "Failed to delete savings goal",
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Savings goals</h1>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) errors.reset();
          }}
        >
          <DialogTrigger render={<Button disabled={accounts.length === 0} />}>New goal</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New savings goal</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-name">Name</Label>
                <Input
                  {...errors.fieldProps("name")}
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    errors.clear("name");
                  }}
                  placeholder="Emergency fund"
                />
                <FieldError fieldId="goal-name">{errors.fieldErrors.name}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-account">Account</Label>
                <Select
                  value={accountId}
                  onValueChange={(v) => {
                    setAccountId(v ?? "");
                    errors.clear("account");
                  }}
                  required
                >
                  <SelectTrigger {...errors.fieldProps("account")}>
                    <SelectValue placeholder="Select account">
                      {(value: string | null) => (value ? accountName(value) : "Select account")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError fieldId="goal-account">{errors.fieldErrors.account}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-allocation">Amount set aside (optional)</Label>
                <Input
                  {...errors.fieldProps("allocated", "goal-allocation-hint")}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={allocatedAmount}
                  onChange={(e) => {
                    setAllocatedAmount(e.target.value);
                    errors.clear("allocated");
                  }}
                />
                <FieldError fieldId="goal-allocation">{errors.fieldErrors.allocated}</FieldError>
                <p id="goal-allocation-hint" className="text-xs text-muted-foreground">
                  The part of this account&apos;s balance that belongs to this goal. Leave blank to count whatever
                  the account holds beyond its other goals.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-amount">Target amount</Label>
                <Input
                  {...errors.fieldProps("target")}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={targetAmount}
                  onChange={(e) => {
                    setTargetAmount(e.target.value);
                    errors.clear("target");
                  }}
                />
                <FieldError fieldId="goal-amount">{errors.fieldErrors.target}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-date">Target date (optional)</Label>
                <Input id="goal-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
              </div>
              <FormError>{errors.formError}</FormError>
              <DialogFooter>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <LoadingState variant="cards" />
      ) : goals.length === 0 ? (
        <p className="text-muted-foreground">No savings goals yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagination.pageItems.map((goal) => (
            <Card key={goal.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{goal.name}</span>
                  <span className="flex gap-1">
                    <Button variant="ghost" size="sm" aria-label={`Allocate to ${goal.name}`} onClick={() => openAllocate(goal)}>
                      Allocate
                    </Button>
                    <Button variant="ghost" size="sm" aria-label={`Delete ${goal.name}`} onClick={() => handleDelete(goal)}>
                      Delete
                    </Button>
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Progress
                  value={goal.percentUsed}
                  aria-label={`${goal.name} savings goal`}
                  getAriaValueText={() => `${formatCurrency(goal.currentAmount)} of ${formatCurrency(goal.targetAmount)} saved`}
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{formatCurrency(goal.currentAmount)} saved</span>
                  <span>{formatCurrency(goal.targetAmount)} goal</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {goal.accountName} ·{" "}
                  {goal.allocatedAmount !== null
                    ? `${formatCurrency(goal.allocatedAmount)} set aside`
                    : "counts what's left in the account"}
                </p>
                {goal.needsAllocation && (
                  <p className="text-sm text-destructive">
                    Other goals share this account without an allocation. Allocate an amount to count progress.
                  </p>
                )}
                {goal.overAllocated && (
                  <p className="text-sm text-destructive">
                    This account&apos;s allocations add up to more than its balance.
                  </p>
                )}

                {goal.reached ? (
                  <Badge variant="success" className="w-fit">
                    Goal reached
                  </Badge>
                ) : goal.targetDate ? (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={goal.onTrack ? "success" : "destructive"}>
                        {goal.onTrack ? "On track" : "Behind schedule"}
                      </Badge>
                      <span className="text-sm text-muted-foreground">by {formatDate(goal.targetDate)}</span>
                    </div>
                    {goal.requiredMonthlyContribution != null && goal.requiredMonthlyContribution > 0 && (
                      <p className={cn("text-sm", goal.onTrack ? "text-muted-foreground" : "text-destructive")}>
                        {formatCurrency(goal.requiredMonthlyContribution)}/month needed
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">{formatCurrency(goal.remaining)} remaining</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={allocating !== null} onOpenChange={(o) => !o && setAllocating(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Allocate to {allocating?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAllocate} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="allocation">Amount set aside</Label>
              <Input
                {...allocationErrors.fieldProps("allocation", "allocation-hint")}
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={allocationInput}
                onChange={(e) => {
                  setAllocationInput(e.target.value);
                  allocationErrors.clear("allocation");
                }}
              />
              <FieldError fieldId="allocation">{allocationErrors.fieldErrors.allocation}</FieldError>
              <p id="allocation-hint" className="text-xs text-muted-foreground">
                The part of {allocating?.accountName}&apos;s balance that belongs to this goal. Leave blank to count
                whatever the account holds beyond its other goals.
              </p>
            </div>
            <FormError>{allocationErrors.formError}</FormError>
            <DialogFooter>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
