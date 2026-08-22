"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Account, SavingsGoal } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  const [accountId, setAccountId] = useState("");
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");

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
    setSubmitting(true);
    try {
      await api.post("/savings-goals", {
        accountId,
        name,
        targetAmount: Number(targetAmount),
        targetDate: targetDate ? new Date(targetDate).toISOString() : undefined,
      });
      setName("");
      setTargetAmount("");
      setTargetDate("");
      setOpen(false);
      await loadGoals();
      toast.success("Savings goal created");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to create savings goal");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/savings-goals/${id}`);
      await loadGoals();
      toast.success("Savings goal deleted");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete savings goal");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Savings goals</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button disabled={accounts.length === 0} />}>New goal</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New savings goal</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-name">Name</Label>
                <Input id="goal-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Emergency fund" />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Account</Label>
                <Select value={accountId} onValueChange={(v) => setAccountId(v ?? "")} required>
                  <SelectTrigger>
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
                <p className="text-xs text-muted-foreground">Progress tracks this account&apos;s balance.</p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-amount">Target amount</Label>
                <Input
                  id="goal-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="goal-date">Target date (optional)</Label>
                <Input id="goal-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={submitting || !accountId}>
                  {submitting ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : goals.length === 0 ? (
        <p className="text-muted-foreground">No savings goals yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagination.pageItems.map((goal) => (
            <Card key={goal.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{goal.name}</span>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(goal.id)}>
                    Delete
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Progress value={goal.percentUsed} />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{formatCurrency(goal.currentAmount)} saved</span>
                  <span>{formatCurrency(goal.targetAmount)} goal</span>
                </div>
                <p className="text-sm text-muted-foreground">{goal.accountName}</p>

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
