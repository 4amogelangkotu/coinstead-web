"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type { Account, Category, RecurringFrequency, RecurringTransaction, RunRecurringResult, TransactionType } from "@/lib/types";
import { removeWithUndo } from "@/lib/undo-delete";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { amountError, useFormErrors } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Amount } from "@/components/amount";
import { TransactionTypeBadge } from "@/components/transaction-type-badge";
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
import { SortableTableHead } from "@/components/sortable-table-head";
import { useSort } from "@/hooks/use-sort";
import { DetailRow, DetailsSheet, MobileList, MobileListRow } from "@/components/mobile-list";
import { TransactionTypeIcon } from "@/components/transaction-type-icon";

const TRANSACTION_TYPES: TransactionType[] = ["INCOME", "EXPENSE", "TRANSFER"];
const TYPE_LABELS: Record<TransactionType, string> = { INCOME: "Income", EXPENSE: "Expense", TRANSFER: "Transfer" };
const FREQUENCIES: RecurringFrequency[] = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];

export default function RecurringPage() {
  const [items, setItems] = useState<RecurringTransaction[]>([]);
  // The rule open in the phone details sheet.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({
    account: "recurring-account",
    toAccount: "recurring-to-account",
    amount: "amount",
    nextRunDate: "nextRunDate",
  });
  const [running, setRunning] = useState(false);

  const [accountId, setAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [type, setType] = useState<TransactionType>("EXPENSE");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<RecurringFrequency>("MONTHLY");
  const [nextRunDate, setNextRunDate] = useState("");

  function accountName(id: string) {
    return accounts.find((a) => a.id === id)?.name ?? "-";
  }

  function categoryName(id: string | null) {
    if (!id) return "Uncategorized";
    return categories.find((c) => c.id === id)?.name ?? "Uncategorized";
  }

  const isTransfer = type === "TRANSFER";
  // A transfer rule created before destinations existed can't run until it's recreated.
  // "MONTHLY" -> "Monthly", for the phone list where space is tight.
  const frequencyLabel = (f: RecurringFrequency) => f.charAt(0) + f.slice(1).toLowerCase();
  const needsDestination = (r: RecurringTransaction) => r.type === "TRANSFER" && !r.toAccountId;

  function ruleAccountLabel(r: RecurringTransaction) {
    if (r.type !== "TRANSFER") return accountName(r.accountId);
    return `${accountName(r.accountId)} → ${r.toAccountId ? accountName(r.toAccountId) : "?"}`;
  }

  function recurringSortValue(r: RecurringTransaction, key: string): string | number | null {
    switch (key) {
      case "description":
        return (r.description ?? "").toLowerCase();
      case "account":
        return ruleAccountLabel(r).toLowerCase();
      case "type":
        return r.type;
      case "amount":
        return Number(r.amount);
      case "frequency":
        return r.frequency;
      case "nextRunDate":
        return new Date(r.nextRunDate).getTime();
      default:
        return null;
    }
  }

  const sort = useSort(items, recurringSortValue);
  const pagination = usePagination(sort.sortedItems, 10);

  function loadRecurring() {
    return api.get<RecurringTransaction[]>("/recurring-transactions").then(setItems);
  }

  useEffect(() => {
    Promise.all([
      loadRecurring(),
      api.get<Account[]>("/accounts").then(setAccounts),
      api.get<Category[]>("/categories").then(setCategories),
    ])
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load recurring transactions"))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const invalid = errors.report({
      account: accountId ? undefined : isTransfer ? "Choose the account to move money from." : "Choose an account.",
      toAccount: isTransfer && !toAccountId ? "Choose the account to move money to." : undefined,
      amount: amountError(amount),
      nextRunDate: nextRunDate ? undefined : "Choose the date of the first transaction.",
    });
    if (invalid) return;
    setSubmitting(true);
    try {
      await api.post("/recurring-transactions", {
        accountId,
        toAccountId: isTransfer ? toAccountId : undefined,
        categoryId: !isTransfer && categoryId ? categoryId : undefined,
        type,
        amount: Number(amount),
        description: description || undefined,
        frequency,
        nextRunDate: new Date(nextRunDate).toISOString(),
      });
      setAmount("");
      setDescription("");
      setOpen(false);
      await loadRecurring();
      toast.success("Recurring transaction created");
    } catch (err) {
      errors.setFormError(
        err instanceof ApiClientError
          ? err.message
          : "Couldn't create the recurring transaction. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleDelete(rule: RecurringTransaction) {
    setSelectedId(null);
    removeWithUndo(rule, setItems, {
      message: `${rule.description || "Recurring transaction"} deleted`,
      commit: () => api.delete(`/recurring-transactions/${rule.id}`),
      errorMessage: "Failed to delete recurring transaction",
    });
  }

  async function handleRunDue() {
    setRunning(true);
    try {
      const result = await api.post<RunRecurringResult>("/recurring-transactions/run");
      toast.success(`${result.created} transaction(s) created`);
      if (result.skipped?.length) {
        toast.warning(`${result.skipped.length} transfer rule(s) skipped: they have no destination account. Recreate them to run.`);
      }
      await loadRecurring();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to run due recurring transactions");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Recurring transactions</h1>
          <p className="text-sm text-muted-foreground">Due rules run automatically every hour, catching up anything missed.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleRunDue} disabled={running}>
            {running ? "Running..." : "Run due now"}
          </Button>
          <Dialog
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next) errors.reset();
            }}
          >
            <DialogTrigger render={<Button disabled={accounts.length === 0} />}>New recurring</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New recurring transaction</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} noValidate className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="recurring-type">Type</Label>
                  <Select value={type} onValueChange={(v) => setType(v as TransactionType)}>
                    <SelectTrigger id="recurring-type">
                      <SelectValue>{(value: TransactionType) => TYPE_LABELS[value]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {TRANSACTION_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {TYPE_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="recurring-account">{isTransfer ? "From account" : "Account"}</Label>
                  <Select
                    value={accountId}
                    onValueChange={(v) => {
                      setAccountId(v ?? "");
                      errors.clear("account");
                      if (v === toAccountId) setToAccountId("");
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
                  <FieldError fieldId="recurring-account">{errors.fieldErrors.account}</FieldError>
                </div>
                {isTransfer ? (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="recurring-to-account">To account</Label>
                    <Select
                      value={toAccountId}
                      onValueChange={(v) => {
                        setToAccountId(v ?? "");
                        errors.clear("toAccount");
                      }}
                      required
                    >
                      <SelectTrigger {...errors.fieldProps("toAccount")}>
                        <SelectValue placeholder="Select destination">
                          {(value: string | null) => (value ? accountName(value) : "Select destination")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {accounts
                          .filter((a) => a.id !== accountId)
                          .map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FieldError fieldId="recurring-to-account">{errors.fieldErrors.toAccount}</FieldError>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="recurring-category">Category</Label>
                    <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? "")}>
                      <SelectTrigger id="recurring-category">
                        <SelectValue placeholder="Uncategorized">
                          {(value: string | null) => categoryName(value)}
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
                )}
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
                  <Label htmlFor="description">Description</Label>
                  <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="recurring-frequency">Frequency</Label>
                  <Select value={frequency} onValueChange={(v) => setFrequency(v as RecurringFrequency)}>
                    <SelectTrigger id="recurring-frequency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FREQUENCIES.map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="nextRunDate">Next run date</Label>
                  <Input
                    {...errors.fieldProps("nextRunDate")}
                    type="date"
                    required
                    value={nextRunDate}
                    onChange={(e) => {
                      setNextRunDate(e.target.value);
                      errors.clear("nextRunDate");
                    }}
                  />
                  <FieldError fieldId="nextRunDate">{errors.fieldErrors.nextRunDate}</FieldError>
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
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <>
          <MobileList label="Recurring transactions" empty="No recurring transactions yet.">
            {pagination.pageItems.map((r) => (
              <MobileListRow
                key={r.id}
                leading={<TransactionTypeIcon type={r.type} />}
                title={r.description || "-"}
                subtitle={
                  needsDestination(r) ? (
                    <span className="text-destructive">Not running: no destination</span>
                  ) : (
                    `${frequencyLabel(r.frequency)} · ${formatDate(r.nextRunDate)}`
                  )
                }
                trailing={<Amount value={r.amount} type={r.type} />}
                onOpen={() => setSelectedId(r.id)}
              />
            ))}
          </MobileList>
          <DetailsSheet
            open={!!selected}
            onOpenChange={(isOpen) => !isOpen && setSelectedId(null)}
            title={selected?.description || "Recurring transaction"}
            description={selected ? `${frequencyLabel(selected.frequency)} · next run ${formatDate(selected.nextRunDate)}` : undefined}
          >
            {selected && (
              <>
                <DetailRow label="Amount">
                  <Amount value={selected.amount} type={selected.type} />
                </DetailRow>
                <DetailRow label="Type">
                  <TransactionTypeBadge type={selected.type} />
                </DetailRow>
                <DetailRow label="Account">{ruleAccountLabel(selected)}</DetailRow>
                {needsDestination(selected) && (
                  <p className="text-sm text-destructive">No destination: not running. Recreate it.</p>
                )}
                <Button variant="destructive" className="w-full" onClick={() => handleDelete(selected)}>
                  Delete recurring transaction
                </Button>
              </>
            )}
          </DetailsSheet>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead sortKey="description" activeKey={sort.sortKey} direction={sort.direction} onSort={sort.toggleSort}>
                    Description
                  </SortableTableHead>
                  <SortableTableHead sortKey="account" activeKey={sort.sortKey} direction={sort.direction} onSort={sort.toggleSort}>
                    Account
                  </SortableTableHead>
                  <SortableTableHead sortKey="type" activeKey={sort.sortKey} direction={sort.direction} onSort={sort.toggleSort}>
                    Type
                  </SortableTableHead>
                  <SortableTableHead
                    sortKey="amount"
                    activeKey={sort.sortKey}
                    direction={sort.direction}
                    onSort={sort.toggleSort}
                    className="text-right"
                    align="right"
                  >
                    Amount
                  </SortableTableHead>
                  <SortableTableHead sortKey="frequency" activeKey={sort.sortKey} direction={sort.direction} onSort={sort.toggleSort}>
                    Frequency
                  </SortableTableHead>
                  <SortableTableHead sortKey="nextRunDate" activeKey={sort.sortKey} direction={sort.direction} onSort={sort.toggleSort}>
                    Next run
                  </SortableTableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.description || "-"}</TableCell>
                    <TableCell>
                      {ruleAccountLabel(r)}
                      {needsDestination(r) && (
                        <span className="block text-xs text-destructive">No destination: not running. Recreate it.</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <TransactionTypeBadge type={r.type} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Amount value={r.amount} type={r.type} />
                    </TableCell>
                    <TableCell>{r.frequency}</TableCell>
                    <TableCell>{formatDate(r.nextRunDate)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" aria-label={`Delete ${r.description || "recurring transaction"}`} onClick={() => handleDelete(r)}>
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No recurring transactions yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <PaginationControls
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        pageSize={pagination.pageSize}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
      />
    </div>
  );
}
