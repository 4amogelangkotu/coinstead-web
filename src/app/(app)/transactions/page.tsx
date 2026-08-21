"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Account, Category, Transaction, TransactionPage, TransactionType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TRANSACTION_TYPES: TransactionType[] = ["INCOME", "EXPENSE", "TRANSFER"];

const PAGE_SIZES = [25, 50, 100];

export default function TransactionsPage() {
  const [page, setPage] = useState<TransactionPage | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [type, setType] = useState<TransactionType>("EXPENSE");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  function accountName(id: string) {
    return accounts.find((a) => a.id === id)?.name ?? "-";
  }

  function categoryName(id: string | null) {
    if (!id) return "Uncategorized";
    return categories.find((c) => c.id === id)?.name ?? "Uncategorized";
  }

  function loadTransactions(targetPage: number, targetPageSize: number) {
    return api.get<TransactionPage>(`/transactions?page=${targetPage}&pageSize=${targetPageSize}`).then(setPage);
  }

  useEffect(() => {
    Promise.all([api.get<Account[]>("/accounts").then(setAccounts), api.get<Category[]>("/categories").then(setCategories)]).catch(
      (err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load accounts/categories")
    );
  }, []);

  useEffect(() => {
    loadTransactions(pageNumber, pageSize)
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load transactions"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, pageSize]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/transactions", {
        accountId,
        categoryId: categoryId || undefined,
        type,
        amount: Number(amount),
        description: description || undefined,
      });
      setAmount("");
      setDescription("");
      setOpen(false);
      if (pageNumber === 1) await loadTransactions(1, pageSize);
      else setPageNumber(1);
      toast.success("Transaction added");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to add transaction");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(t: Transaction) {
    try {
      await api.delete(`/transactions/${t.id}`);
      const isLastItemOnPage = page?.items.length === 1 && pageNumber > 1;
      const targetPage = isLastItemOnPage ? pageNumber - 1 : pageNumber;
      if (targetPage === pageNumber) await loadTransactions(targetPage, pageSize);
      else setPageNumber(targetPage);
      toast.success("Transaction deleted");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete transaction");
    }
  }

  const totalPages = page ? Math.max(1, Math.ceil(page.total / page.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Transactions</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button disabled={accounts.length === 0} />}>New transaction</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New transaction</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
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
              </div>
              <div className="flex flex-col gap-2">
                <Label>Category</Label>
                <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? "")}>
                  <SelectTrigger>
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
              <div className="flex flex-col gap-2">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as TransactionType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRANSACTION_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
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
                <Label htmlFor="description">Description</Label>
                <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={submitting || !accountId}>
                  {submitting ? "Adding..." : "Add transaction"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {page?.items.map((t) => (
              <TableRow key={t.id}>
                <TableCell>{formatDate(t.date)}</TableCell>
                <TableCell>{t.description || "-"}</TableCell>
                <TableCell>{accountName(t.accountId)}</TableCell>
                <TableCell>{categoryName(t.categoryId)}</TableCell>
                <TableCell>
                  <Badge variant={t.type === "EXPENSE" ? "destructive" : "secondary"}>{t.type}</Badge>
                </TableCell>
                <TableCell className="text-right">{formatCurrency(t.amount)}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(t)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {page?.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  No transactions yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}

      {page && page.total > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(pageNumber - 1) * page.pageSize + 1}
            {"–"}
            {Math.min(pageNumber * page.pageSize, page.total)} of {page.total}
          </p>
          <div className="flex items-center gap-3">
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                if (!v) return;
                setPageSize(Number(v));
                setPageNumber(1);
              }}
            >
              <SelectTrigger size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} / page
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                disabled={pageNumber <= 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pageNumber} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                disabled={pageNumber >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
