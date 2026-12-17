"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type { Account, Category, Transaction, TransactionPage, TransactionType } from "@/lib/types";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Amount } from "@/components/amount";
import { TransactionTypeBadge } from "@/components/transaction-type-badge";
import { TransactionTypeIcon } from "@/components/transaction-type-icon";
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
import { SortableTableHead, type SortDirection } from "@/components/sortable-table-head";
import { DetailRow, DetailsSheet, MobileList, MobileListRow } from "@/components/mobile-list";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SlidersHorizontal } from "lucide-react";
import { clearQuickAdd, isQuickAddPending, onQuickAdd } from "@/lib/quick-add";
import { deleteWithUndo, reinsert } from "@/lib/undo-delete";
import { FieldError, FormError } from "@/components/ui/field-error";
import { useFormErrors } from "@/lib/form-errors";

const TRANSACTION_TYPES: TransactionType[] = ["INCOME", "EXPENSE", "TRANSFER"];
const CREATABLE_TRANSACTION_TYPES: TransactionType[] = ["INCOME", "EXPENSE"];

const PAGE_SIZES = [25, 50, 100];

function amountError(value: string) {
  if (!value.trim()) return "Enter an amount.";
  if (!(Number(value) > 0)) return "Enter an amount greater than 0.";
  return undefined;
}

export default function TransactionsPage() {
  const [page, setPage] = useState<TransactionPage | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(isQuickAddPending);
  const [submitting, setSubmitting] = useState(false);
  const createErrors = useFormErrors({ account: "tx-account", amount: "amount" });
  const transferErrors = useFormErrors({ from: "tx-from-account", to: "tx-to-account", amount: "transfer-amount" });

  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterAccountId, setFilterAccountId] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterType, setFilterType] = useState<TransactionType | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("desc");

  // The transaction open in the phone details sheet. Kept as an id so the sheet
  // shows the row as it stands after a category change.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = page?.items.find((item) => item.id === selectedId) ?? null;

  // Phones have no column headers to sort by, so they get these presets instead.
  const mobileSortValue =
    !sortBy || (sortBy === "date" && sortDir === "desc")
      ? "newest"
      : sortBy === "date"
        ? "oldest"
        : sortBy === "amount"
          ? `amount-${sortDir}`
          : "column";

  function applyMobileSort(value: string) {
    const presets: Record<string, [string | null, SortDirection]> = {
      newest: [null, "desc"],
      oldest: ["date", "asc"],
      "amount-desc": ["amount", "desc"],
      "amount-asc": ["amount", "asc"],
    };
    const preset = presets[value];
    if (!preset) return;
    setSortBy(preset[0]);
    setSortDir(preset[1]);
    setPageNumber(1);
  }

  function toggleSort(key: string) {
    if (sortBy === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir("asc");
    }
    setPageNumber(1);
  }

  const [filtersOpen, setFiltersOpen] = useState(false);
  // Filters in the phone sheet that are set; search stays outside it, so it is not counted.
  const activeFilterCount = [filterAccountId, filterCategoryId, filterType, dateFrom, dateTo].filter(Boolean).length;

  const hasActiveFilters =
    !!searchInput || !!filterAccountId || !!filterCategoryId || !!filterType || !!dateFrom || !!dateTo;

  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [type, setType] = useState<TransactionType>("EXPENSE");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDescription, setTransferDescription] = useState("");

  function accountName(id: string) {
    return accounts.find((a) => a.id === id)?.name ?? "-";
  }

  function categoryName(id: string | null) {
    if (!id) return "Uncategorized";
    return categories.find((c) => c.id === id)?.name ?? "Uncategorized";
  }

  function loadTransactions(targetPage: number, targetPageSize: number) {
    const params = new URLSearchParams();
    params.set("page", String(targetPage));
    params.set("pageSize", String(targetPageSize));
    if (filterAccountId) params.set("accountId", filterAccountId);
    if (filterCategoryId) params.set("categoryId", filterCategoryId);
    if (filterType) params.set("type", filterType);
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (dateFrom) params.set("from", new Date(`${dateFrom}T00:00:00.000`).toISOString());
    if (dateTo) params.set("to", new Date(`${dateTo}T23:59:59.999`).toISOString());
    if (sortBy) {
      params.set("sortBy", sortBy);
      params.set("sortDir", sortDir);
    }
    return api.get<TransactionPage>(`/transactions?${params.toString()}`).then(setPage);
  }

  function clearFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setFilterAccountId("");
    setFilterCategoryId("");
    setFilterType("");
    setDateFrom("");
    setDateTo("");
    setPageNumber(1);
  }

  useEffect(() => {
    Promise.all([api.get<Account[]>("/accounts").then(setAccounts), api.get<Category[]>("/categories").then(setCategories)]).catch(
      (err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load accounts/categories")
    );
  }, []);

  // The phone tab bar's Add button opens the New transaction dialog: on arrival, when it
  // brought us here (the initial state above), or while this page is already open.
  useEffect(() => {
    clearQuickAdd();
    return onQuickAdd(() => {
      clearQuickAdd();
      setOpen(true);
    });
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPageNumber(1);
    }, 350);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    loadTransactions(pageNumber, pageSize)
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load transactions"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, pageSize, debouncedSearch, filterAccountId, filterCategoryId, filterType, dateFrom, dateTo, sortBy, sortDir]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const invalid = createErrors.report({
      account: accountId ? undefined : "Choose an account.",
      amount: amountError(amount),
    });
    if (invalid) return;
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
      createErrors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't add the transaction. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTransfer(e: FormEvent) {
    e.preventDefault();
    const invalid = transferErrors.report({
      from: fromAccountId ? undefined : "Choose the account to move money from.",
      to: !toAccountId
        ? "Choose the account to move money to."
        : toAccountId === fromAccountId
          ? "Choose a different account from the one you're moving money from."
          : undefined,
      amount: amountError(transferAmount),
    });
    if (invalid) return;
    setTransferSubmitting(true);
    try {
      await api.post("/transactions/transfer", {
        fromAccountId,
        toAccountId,
        amount: Number(transferAmount),
        description: transferDescription || undefined,
      });
      setFromAccountId("");
      setToAccountId("");
      setTransferAmount("");
      setTransferDescription("");
      setTransferOpen(false);
      if (pageNumber === 1) await loadTransactions(1, pageSize);
      else setPageNumber(1);
      toast.success("Transfer complete");
    } catch (err) {
      transferErrors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't make the transfer. Check your connection and try again."
      );
    } finally {
      setTransferSubmitting(false);
    }
  }

  async function handleCategoryChange(t: Transaction, newCategoryId: string | null) {
    if (newCategoryId === t.categoryId) return;
    setPage((prev) =>
      prev ? { ...prev, items: prev.items.map((item) => (item.id === t.id ? { ...item, categoryId: newCategoryId } : item)) } : prev
    );
    try {
      await api.patch(`/transactions/${t.id}`, { categoryId: newCategoryId });
      toast.success("Category updated");
    } catch (err) {
      setPage((prev) =>
        prev ? { ...prev, items: prev.items.map((item) => (item.id === t.id ? { ...item, categoryId: t.categoryId } : item)) } : prev
      );
      toast.error(err instanceof ApiClientError ? err.message : "Failed to update category");
    }
  }

  function handleDelete(t: Transaction) {
    setSelectedId(null);
    const fromPage = pageNumber;
    const emptiesPage = page?.items.length === 1 && pageNumber > 1;
    let index = -1;
    deleteWithUndo({
      message: `${t.description || "Transaction"} deleted`,
      hide: () =>
        setPage((p) => {
          if (!p) return p;
          index = p.items.findIndex((i) => i.id === t.id);
          return { ...p, items: p.items.filter((i) => i.id !== t.id), total: p.total - 1 };
        }),
      // Only back onto the page it came from; elsewhere it shows up when that page loads.
      restore: () =>
        setPage((p) =>
          p && p.page === fromPage && !p.items.some((i) => i.id === t.id)
            ? { ...p, items: reinsert(p.items, t, index), total: p.total + 1 }
            : p
        ),
      commit: () => api.delete(`/transactions/${t.id}`),
      errorMessage: "Failed to delete transaction",
      // Step back a page once its last row is gone.
      onDeleted: () => {
        if (emptiesPage) setPageNumber((n) => (n === fromPage ? n - 1 : n));
      },
    });
  }

  const totalPages = page ? Math.max(1, Math.ceil(page.total / page.pageSize)) : 1;

  // The filters other than search. Inline from md up; on phones they sit in a bottom
  // sheet, stacked with visible labels (`inSheet`), behind a Filters button.
  function renderFilterControls(inSheet: boolean) {
    const field = (id: string, label: string, control: React.ReactNode) =>
      inSheet ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id}>{label}</Label>
          {control}
        </div>
      ) : (
        control
      );
    const triggerProps = (id: string, label: string) =>
      inSheet ? { id, className: "w-full" } : { size: "sm" as const, "aria-label": label };
    const dateProps = (id: string, label: string) =>
      inSheet ? { id } : { "aria-label": label, className: "md:w-40" };
    const suffix = inSheet ? "-sheet" : "";

    return (
      <>
        {field(
          `filter-account${suffix}`,
          "Account",
          <Select
            value={filterAccountId}
            onValueChange={(v) => {
              setFilterAccountId(v ?? "");
              setPageNumber(1);
            }}
          >
            <SelectTrigger {...triggerProps(`filter-account${suffix}`, "Filter by account")}>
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
        )}
        {field(
          `filter-category${suffix}`,
          "Category",
          <Select
            value={filterCategoryId}
            onValueChange={(v) => {
              setFilterCategoryId(v ?? "");
              setPageNumber(1);
            }}
          >
            <SelectTrigger {...triggerProps(`filter-category${suffix}`, "Filter by category")}>
              <SelectValue>{(value: string | null) => (value ? categoryName(value) : "All categories")}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {field(
          `filter-type${suffix}`,
          "Type",
          <Select
            value={filterType}
            onValueChange={(v) => {
              setFilterType((v as TransactionType | "") ?? "");
              setPageNumber(1);
            }}
          >
            <SelectTrigger {...triggerProps(`filter-type${suffix}`, "Filter by type")}>
              <SelectValue>{(value: string | null) => value || "All types"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All types</SelectItem>
              {TRANSACTION_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className={inSheet ? "grid grid-cols-2 gap-3" : "contents"}>
          {field(
            `filter-from${suffix}`,
            "From",
            <Input
              type="date"
              {...dateProps(`filter-from${suffix}`, "From date")}
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPageNumber(1);
              }}
            />
          )}
          {field(
            `filter-to${suffix}`,
            "To",
            <Input
              type="date"
              {...dateProps(`filter-to${suffix}`, "To date")}
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPageNumber(1);
              }}
            />
          )}
        </div>
        {hasActiveFilters && (
          <Button variant={inSheet ? "outline" : "ghost"} size={inSheet ? "default" : "sm"} onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Transactions</h1>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Dialog
            open={transferOpen}
            onOpenChange={(next) => {
              setTransferOpen(next);
              if (!next) transferErrors.reset();
            }}
          >
            <DialogTrigger render={<Button variant="outline" disabled={accounts.length < 2} />}>Transfer</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Transfer between accounts</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleTransfer} noValidate className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="tx-from-account">From account</Label>
                  <Select
                    value={fromAccountId}
                    onValueChange={(v) => {
                      setFromAccountId(v ?? "");
                      transferErrors.clear("from");
                      transferErrors.clear("to");
                    }}
                    required
                  >
                    <SelectTrigger {...transferErrors.fieldProps("from")}>
                      <SelectValue placeholder="Select account">
                        {(value: string | null) => (value ? accountName(value) : "Select account")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((a) => (
                        <SelectItem key={a.id} value={a.id} disabled={a.id === toAccountId}>
                          {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError fieldId="tx-from-account">{transferErrors.fieldErrors.from}</FieldError>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="tx-to-account">To account</Label>
                  <Select
                    value={toAccountId}
                    onValueChange={(v) => {
                      setToAccountId(v ?? "");
                      transferErrors.clear("to");
                    }}
                    required
                  >
                    <SelectTrigger {...transferErrors.fieldProps("to")}>
                      <SelectValue placeholder="Select account">
                        {(value: string | null) => (value ? accountName(value) : "Select account")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((a) => (
                        <SelectItem key={a.id} value={a.id} disabled={a.id === fromAccountId}>
                          {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError fieldId="tx-to-account">{transferErrors.fieldErrors.to}</FieldError>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="transfer-amount">Amount</Label>
                  <Input
                    {...transferErrors.fieldProps("amount")}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    required
                    value={transferAmount}
                    onChange={(e) => {
                      setTransferAmount(e.target.value);
                      transferErrors.clear("amount");
                    }}
                  />
                  <FieldError fieldId="transfer-amount">{transferErrors.fieldErrors.amount}</FieldError>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="transfer-description">Description</Label>
                  <Input
                    id="transfer-description"
                    placeholder="Optional"
                    value={transferDescription}
                    onChange={(e) => setTransferDescription(e.target.value)}
                  />
                </div>
                <FormError>{transferErrors.formError}</FormError>
                <DialogFooter>
                  <Button type="submit" disabled={transferSubmitting}>
                    {transferSubmitting ? "Transferring..." : "Transfer"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next) createErrors.reset();
            }}
          >
          <DialogTrigger render={<Button disabled={accounts.length === 0} />}>New transaction</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New transaction</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="tx-account">Account</Label>
                <Select
                  value={accountId}
                  onValueChange={(v) => {
                    setAccountId(v ?? "");
                    createErrors.clear("account");
                  }}
                  required
                >
                  <SelectTrigger {...createErrors.fieldProps("account")}>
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
                <FieldError fieldId="tx-account">{createErrors.fieldErrors.account}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="tx-category">Category</Label>
                <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? "")}>
                  <SelectTrigger id="tx-category">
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
                <Label htmlFor="tx-type">Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as TransactionType)}>
                  <SelectTrigger id="tx-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CREATABLE_TRANSACTION_TYPES.map((t) => (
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
                  {...createErrors.fieldProps("amount")}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    createErrors.clear("amount");
                  }}
                />
                <FieldError fieldId="amount">{createErrors.fieldErrors.amount}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="description">Description</Label>
                <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <FormError>{createErrors.formError}</FormError>
              <DialogFooter>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Adding..." : "Add transaction"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <div className="flex gap-2 md:contents">
          <Input
            placeholder="Search description..."
            aria-label="Search descriptions"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="md:w-56"
          />
          <Button
            variant="outline"
            className="shrink-0 md:hidden"
            onClick={() => setFiltersOpen(true)}
            aria-label={activeFilterCount ? `Filters, ${activeFilterCount} active` : "Filters"}
          >
            <SlidersHorizontal />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
        <div className="hidden md:contents">{renderFilterControls(false)}</div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <SheetHeader>
            <SheetTitle>Filter transactions</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4">
            {renderFilterControls(true)}
            <Button className="w-full" onClick={() => setFiltersOpen(false)}>
              Show {page ? `${page.total} ` : ""}transaction{page?.total === 1 ? "" : "s"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {loading ? (
        <LoadingState />
      ) : (
        <>
          <div className="flex flex-col gap-3 md:hidden">
            <Select value={mobileSortValue} onValueChange={(v) => v && applyMobileSort(v)}>
              <SelectTrigger size="sm" aria-label="Sort transactions" className="self-end">
                <SelectValue>
                  {(value: string | null) =>
                    ({
                      newest: "Newest first",
                      oldest: "Oldest first",
                      "amount-desc": "Largest amount first",
                      "amount-asc": "Smallest amount first",
                    })[value ?? ""] ?? "Sorted by column"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="amount-desc">Largest amount first</SelectItem>
                <SelectItem value="amount-asc">Smallest amount first</SelectItem>
              </SelectContent>
            </Select>
            <MobileList
              label="Transactions"
              empty={hasActiveFilters ? "No transactions match your filters." : "No transactions yet."}
            >
              {page?.items.map((t) => (
                <MobileListRow
                  key={t.id}
                  leading={<TransactionTypeIcon type={t.type} />}
                  title={t.description || "-"}
                  subtitle={`${formatDate(t.date)} · ${categoryName(t.categoryId)}`}
                  trailing={<Amount value={t.amount} type={t.type} transferDirection={t.transferDirection} />}
                  onOpen={() => setSelectedId(t.id)}
                />
              ))}
            </MobileList>
            <DetailsSheet
              open={!!selected}
              onOpenChange={(isOpen) => !isOpen && setSelectedId(null)}
              title={selected?.description || "Transaction"}
              description={selected ? formatDate(selected.date) : undefined}
            >
              {selected && (
                <>
                  <DetailRow label="Amount">
                    <Amount value={selected.amount} type={selected.type} transferDirection={selected.transferDirection} />
                  </DetailRow>
                  <DetailRow label="Type">
                    <TransactionTypeBadge type={selected.type} />
                  </DetailRow>
                  <DetailRow label="Account">{accountName(selected.accountId)}</DetailRow>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="tx-detail-category">Category</Label>
                    <Select
                      value={selected.categoryId ?? ""}
                      onValueChange={(v) => handleCategoryChange(selected, v || null)}
                    >
                      <SelectTrigger id="tx-detail-category" className="w-full">
                        <SelectValue>{(value: string | null) => categoryName(value)}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Uncategorized</SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button variant="destructive" className="w-full" onClick={() => handleDelete(selected)}>
                    Delete transaction
                  </Button>
                </>
              )}
            </DetailsSheet>
          </div>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead sortKey="date" activeKey={sortBy} direction={sortDir} onSort={toggleSort}>
                    Date
                  </SortableTableHead>
                  <SortableTableHead sortKey="description" activeKey={sortBy} direction={sortDir} onSort={toggleSort}>
                    Description
                  </SortableTableHead>
                  <SortableTableHead sortKey="account" activeKey={sortBy} direction={sortDir} onSort={toggleSort}>
                    Account
                  </SortableTableHead>
                  <SortableTableHead sortKey="category" activeKey={sortBy} direction={sortDir} onSort={toggleSort}>
                    Category
                  </SortableTableHead>
                  <SortableTableHead sortKey="type" activeKey={sortBy} direction={sortDir} onSort={toggleSort}>
                    Type
                  </SortableTableHead>
                  <SortableTableHead
                    sortKey="amount"
                    activeKey={sortBy}
                    direction={sortDir}
                    onSort={toggleSort}
                    className="text-right"
                    align="right"
                  >
                    Amount
                  </SortableTableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {page?.items.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{formatDate(t.date)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <TransactionTypeIcon type={t.type} className="size-7" />
                        <span>{t.description || "-"}</span>
                      </div>
                    </TableCell>
                    <TableCell>{accountName(t.accountId)}</TableCell>
                    <TableCell>
                      <Select value={t.categoryId ?? ""} onValueChange={(v) => handleCategoryChange(t, v || null)}>
                        <SelectTrigger size="sm" aria-label={`Category for ${t.description || "transaction"}`}>
                          <SelectValue>{(value: string | null) => (value ? categoryName(value) : "Uncategorized")}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Uncategorized</SelectItem>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <TransactionTypeBadge type={t.type} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Amount value={t.amount} type={t.type} transferDirection={t.transferDirection} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${t.description || "transaction"} from ${formatDate(t.date)}`}
                        onClick={() => handleDelete(t)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {page?.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      {hasActiveFilters ? "No transactions match your filters." : "No transactions yet."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {page && (
        <PaginationControls
          page={pageNumber}
          totalPages={totalPages}
          total={page.total}
          pageSize={page.pageSize}
          onPageChange={setPageNumber}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPageNumber(1);
          }}
          pageSizeOptions={PAGE_SIZES}
        />
      )}
    </div>
  );
}
