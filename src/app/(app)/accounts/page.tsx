"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { isLiabilityAccountType } from "@/lib/accounts";
import { cn } from "@/lib/utils";
import type { Account, AccountType } from "@/lib/types";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { amountError, requiredError, useFormErrors, wholeNumberError } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AccountTypeIcon, ACCOUNT_TYPE_LABELS } from "@/components/account-type-icon";
import { PaginationControls } from "@/components/pagination-controls";
import { usePagination } from "@/hooks/use-pagination";

const ACCOUNT_TYPES: AccountType[] = ["CHECKING", "SAVINGS", "CREDIT_CARD", "CASH", "INVESTMENT", "CREDIT_ACCOUNT"];

export default function AccountsPage() {
  const formatCurrency = useFormatCurrency();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const pagination = usePagination(accounts, 9);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({
    name: "name",
    creditLimit: "credit-limit",
    minimumPayment: "min-payment",
    paymentDueDay: "due-day",
    interestRate: "interest-rate",
  });
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("CHECKING");
  const [balance, setBalance] = useState("0");
  const [creditLimit, setCreditLimit] = useState("");
  const [minimumPayment, setMinimumPayment] = useState("");
  const [paymentDueDay, setPaymentDueDay] = useState("");
  const [interestRate, setInterestRate] = useState("");

  const isLiability = isLiabilityAccountType(type);

  function loadAccounts() {
    return api.get<Account[]>("/accounts").then(setAccounts);
  }

  useEffect(() => {
    loadAccounts().finally(() => setLoading(false));
  }, []);

  function openCreateDialog() {
    setEditingAccount(null);
    setName("");
    setType("CHECKING");
    setBalance("0");
    setCreditLimit("");
    setMinimumPayment("");
    setPaymentDueDay("");
    setInterestRate("");
    errors.reset();
    setOpen(true);
  }

  function openEditDialog(account: Account) {
    setEditingAccount(account);
    setName(account.name);
    setType(account.type);
    setBalance(account.balance);
    setCreditLimit(account.creditLimit ?? "");
    setMinimumPayment(account.minimumPayment ?? "");
    setPaymentDueDay(account.paymentDueDay != null ? String(account.paymentDueDay) : "");
    setInterestRate(account.interestRate ?? "");
    errors.reset();
    setOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = errors.report({
      name: requiredError(name, "Enter a name for the account."),
      ...(isLiability && {
        creditLimit: amountError(creditLimit, { optional: true, allowZero: true }),
        minimumPayment: amountError(minimumPayment, { optional: true, allowZero: true }),
        paymentDueDay: wholeNumberError(paymentDueDay, 1, 31),
        interestRate: amountError(interestRate, { optional: true, allowZero: true }),
      }),
    });
    if (invalid) return;

    setSubmitting(true);
    try {
      if (editingAccount) {
        await api.patch(`/accounts/${editingAccount.id}`, {
          name,
          type,
          creditLimit: isLiability && creditLimit ? Number(creditLimit) : null,
          minimumPayment: isLiability && minimumPayment ? Number(minimumPayment) : null,
          paymentDueDay: isLiability && paymentDueDay ? Number(paymentDueDay) : null,
          interestRate: isLiability && interestRate ? Number(interestRate) : null,
        });
        toast.success("Account updated");
      } else {
        await api.post("/accounts", {
          name,
          type,
          balance: Number(balance),
          creditLimit: isLiability && creditLimit ? Number(creditLimit) : undefined,
          minimumPayment: isLiability && minimumPayment ? Number(minimumPayment) : undefined,
          paymentDueDay: isLiability && paymentDueDay ? Number(paymentDueDay) : undefined,
          interestRate: isLiability && interestRate ? Number(interestRate) : undefined,
        });
        toast.success("Account created");
      }
      setOpen(false);
      await loadAccounts();
    } catch (err) {
      errors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't save the account. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Deleting an account also deletes its transactions, the savings goals that use it and
  // recurring transactions to or from it, so it asks first instead of offering Undo.
  const [deleting, setDeleting] = useState<Account | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  function confirmDelete(account: Account) {
    setDeleting(account);
    setConfirmOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteSubmitting(true);
    try {
      await api.delete(`/accounts/${deleting.id}`);
      setConfirmOpen(false);
      await loadAccounts();
      toast.success("Account deleted");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete account");
    } finally {
      setDeleteSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Accounts</h1>
        <Button onClick={openCreateDialog}>New account</Button>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setEditingAccount(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingAccount ? "Edit account" : "New account"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  {...errors.fieldProps("name")}
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    errors.clear("name");
                  }}
                  placeholder="e.g. TFG Account"
                />
                <FieldError fieldId="name">{errors.fieldErrors.name}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="account-type">Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as AccountType)}>
                  <SelectTrigger id="account-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACCOUNT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {ACCOUNT_TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {editingAccount && isLiabilityAccountType(editingAccount.type) !== isLiability && (
                  <p className="text-xs text-muted-foreground">
                    Switching between an asset and a liability flips the balance&apos;s sign (
                    {formatCurrency(Number(editingAccount.balance))} becomes{" "}
                    {formatCurrency(-Number(editingAccount.balance))}), so your net worth stays the same.
                  </p>
                )}
                {isLiability && (
                  <p className="text-xs text-muted-foreground">
                    A liability — balance is the amount you owe, and it&apos;s subtracted from your net worth instead
                    of added.
                  </p>
                )}
              </div>
              {!editingAccount && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="balance">{isLiability ? "Amount currently owed" : "Starting balance"}</Label>
                  <Input
                    id="balance"
                    type="number"
                    step="0.01"
                    value={balance}
                    onChange={(e) => setBalance(e.target.value)}
                  />
                </div>
              )}
              {isLiability && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="credit-limit">Credit limit</Label>
                    <Input
                      {...errors.fieldProps("creditLimit")}
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      placeholder="Optional"
                      value={creditLimit}
                      onChange={(e) => {
                        setCreditLimit(e.target.value);
                        errors.clear("creditLimit");
                      }}
                    />
                    <FieldError fieldId="credit-limit">{errors.fieldErrors.creditLimit}</FieldError>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="min-payment">Minimum payment</Label>
                    <Input
                      {...errors.fieldProps("minimumPayment")}
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      placeholder="Optional"
                      value={minimumPayment}
                      onChange={(e) => {
                        setMinimumPayment(e.target.value);
                        errors.clear("minimumPayment");
                      }}
                    />
                    <FieldError fieldId="min-payment">{errors.fieldErrors.minimumPayment}</FieldError>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="due-day">Payment due day</Label>
                    <Input
                      {...errors.fieldProps("paymentDueDay")}
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="1"
                      max="31"
                      placeholder="e.g. 25"
                      value={paymentDueDay}
                      onChange={(e) => {
                        setPaymentDueDay(e.target.value);
                        errors.clear("paymentDueDay");
                      }}
                    />
                    <FieldError fieldId="due-day">{errors.fieldErrors.paymentDueDay}</FieldError>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="interest-rate">Interest rate %</Label>
                    <Input
                      {...errors.fieldProps("interestRate")}
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      placeholder="Optional"
                      value={interestRate}
                      onChange={(e) => {
                        setInterestRate(e.target.value);
                        errors.clear("interestRate");
                      }}
                    />
                    <FieldError fieldId="interest-rate">{errors.fieldErrors.interestRate}</FieldError>
                  </div>
                </div>
              )}
              <FormError>{errors.formError}</FormError>
              <DialogFooter>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : editingAccount ? "Save changes" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <LoadingState variant="cards" />
      ) : accounts.length === 0 ? (
        <p className="text-muted-foreground">No accounts yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagination.pageItems.map((account) => {
            const liability = isLiabilityAccountType(account.type);
            return (
              <Card key={account.id}>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <AccountTypeIcon type={account.type} />
                      <div>
                        <p className="font-medium">{account.name}</p>
                        <p className="text-sm text-muted-foreground">{ACCOUNT_TYPE_LABELS[account.type]}</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Button variant="ghost" size="sm" aria-label={`Edit ${account.name}`} onClick={() => openEditDialog(account)}>
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm" aria-label={`Delete ${account.name}`} onClick={() => confirmDelete(account)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                  <div>
                    <p
                      className={cn(
                        "text-2xl font-semibold tabular-nums",
                        (liability ? Number(account.balance) > 0 : Number(account.balance) < 0) && "text-destructive"
                      )}
                    >
                      {formatCurrency(account.balance)}
                      {liability && <span className="ml-1 text-sm font-normal text-muted-foreground">owed</span>}
                    </p>
                    {liability && (account.creditLimit || account.minimumPayment || account.paymentDueDay) && (
                      <div className="mt-1 flex flex-col gap-0.5 text-xs text-muted-foreground">
                        {account.creditLimit && <span>{formatCurrency(account.creditLimit)} limit</span>}
                        {account.minimumPayment && (
                          <span>
                            {formatCurrency(account.minimumPayment)} min payment
                            {account.paymentDueDay ? ` · due on the ${account.paymentDueDay}${daySuffix(account.paymentDueDay)}` : ""}
                          </span>
                        )}
                        {!account.minimumPayment && account.paymentDueDay && (
                          <span>Due on the {account.paymentDueDay}{daySuffix(account.paymentDueDay)}</span>
                        )}
                        {account.interestRate && <span>{account.interestRate}% interest</span>}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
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

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>
              This also deletes every transaction in this account, the savings goals that use it, and recurring
              transactions to or from it. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteSubmitting}>
              {deleteSubmitting ? "Deleting..." : "Delete account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function daySuffix(day: number): string {
  if (day % 10 === 1 && day % 100 !== 11) return "st";
  if (day % 10 === 2 && day % 100 !== 12) return "nd";
  if (day % 10 === 3 && day % 100 !== 13) return "rd";
  return "th";
}
