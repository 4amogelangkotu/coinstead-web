"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type {
  Account,
  Category,
  StatementImportCapabilities,
  StatementParseMethod,
  StatementParseResult,
  StatementTransactionPreview,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Amount } from "@/components/amount";
import { TransactionTypeBadge } from "@/components/transaction-type-badge";
import { MobileList, MobileListRow } from "@/components/mobile-list";

interface ReviewRow extends StatementTransactionPreview {
  include: boolean;
}

export default function ImportPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accountId, setAccountId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [method, setMethod] = useState<StatementParseMethod>("auto");
  const [aiAvailable, setAiAvailable] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [methodUsed, setMethodUsed] = useState<"claude" | "local" | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      api.get<Account[]>("/accounts").then(setAccounts),
      api.get<Category[]>("/categories").then(setCategories),
      api.get<StatementImportCapabilities>("/statement-imports/capabilities").then((c) => setAiAvailable(c.aiAvailable)),
    ]).catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load accounts/categories"));
  }, []);

  function categoryName(id: string) {
    return categories.find((c) => c.id === id)?.name ?? "Category";
  }

  async function handleParse() {
    if (!accountId || !file) return;
    setParsing(true);
    setRows(null);
    setMethodUsed(null);
    try {
      const form = new FormData();
      form.append("accountId", accountId);
      form.append("method", method);
      // Lets the API match transactions you added by hand to the statement's
      // dates in your own time zone, so near-midnight duplicates are caught.
      form.append("timeZone", Intl.DateTimeFormat().resolvedOptions().timeZone);
      form.append("file", file);
      const result = await api.postForm<StatementParseResult>("/statement-imports/parse", form);
      setRows(result.transactions.map((t) => ({ ...t, include: !t.isDuplicate })));
      setMethodUsed(result.method);
      toast.success(`Found ${result.transactions.length} transaction(s)`);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to parse statement");
    } finally {
      setParsing(false);
    }
  }

  function updateRow(index: number, patch: Partial<ReviewRow>) {
    setRows((prev) => (prev ? prev.map((r, i) => (i === index ? { ...r, ...patch } : r)) : prev));
  }

  async function handleImport() {
    if (!rows) return;
    const toImport = rows.filter((r) => r.include);
    if (toImport.length === 0) return;

    setImporting(true);
    try {
      const result = await api.post<{ created: number }>("/statement-imports/commit", {
        accountId,
        transactions: toImport.map((r) => ({
          date: r.date,
          description: r.description,
          amount: r.amount,
          type: r.type,
          categoryId: r.categoryId,
          categoryName: r.categoryId ? undefined : (r.categoryName ?? undefined),
        })),
      });
      toast.success(`Imported ${result.created} transaction(s)`);
      router.push("/transactions");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to import transactions");
    } finally {
      setImporting(false);
    }
  }

  const includedCount = rows?.filter((r) => r.include).length ?? 0;


  // The review's category picker, shared by the table and the phone list.
  function renderCategoryPicker(row: ReviewRow, index: number, triggerClassName?: string) {
    return (
      <div className="flex flex-col gap-1">
        <Select
          value={row.categoryId ?? ""}
          onValueChange={(v) =>
            updateRow(
              index,
              v
                ? { categoryId: v, isNewCategory: false }
                : { categoryId: null, categoryName: null, isNewCategory: false }
            )
          }
        >
          <SelectTrigger size="sm" className={triggerClassName} aria-label={`Category for ${row.description}`}>
            <SelectValue placeholder="Uncategorized">
              {(value: string | null) =>
                value
                  ? categoryName(value)
                  : row.isNewCategory && row.categoryName
                    ? row.categoryName
                    : "Uncategorized"
              }
            </SelectValue>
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
        {row.isNewCategory && row.categoryName && (
          <span className="text-xs text-muted-foreground">New category</span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Import statement</h1>

      <Card>
        <CardHeader>
          <CardTitle>Upload a statement</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:max-w-xs">
            <Label htmlFor="import-account">Account</Label>
            <Select value={accountId} onValueChange={(v) => setAccountId(v ?? "")} required>
              <SelectTrigger id="import-account">
                <SelectValue placeholder="Select account">
                  {(value: string | null) =>
                    value ? accounts.find((a) => a.id === value)?.name : "Select account"
                  }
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

          <div className="flex flex-col gap-2 sm:max-w-xs">
            <Label htmlFor="statement-file">Statement file (PDF or CSV)</Label>
            <input
              ref={fileInputRef}
              id="statement-file"
              type="file"
              accept="application/pdf,.pdf,.csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
            />
            <p className="text-xs text-muted-foreground">
              CSV files need a header row with columns like Date, Description, and Amount (or Debit/Credit).
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:max-w-xs">
            <Label htmlFor="import-parsing-method">Parsing method</Label>
            <Select value={method} onValueChange={(v) => setMethod((v ?? "auto") as StatementParseMethod)}>
              <SelectTrigger id="import-parsing-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Automatic{aiAvailable ? " (AI, falls back to local)" : " (local)"}</SelectItem>
                {aiAvailable && <SelectItem value="claude">AI-assisted (Claude)</SelectItem>}
                <SelectItem value="local">Local only (no AI, nothing leaves your server)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Button onClick={handleParse} disabled={!accountId || !file || parsing}>
              {parsing ? "Parsing statement..." : "Parse statement"}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {method === "local"
              ? "The file is parsed locally on the server with pattern matching — nothing is sent anywhere. Nothing is saved until you review and confirm below."
              : aiAvailable
                ? "Depending on the method above, the file may be sent to Claude for extraction and/or categorization. Nothing is saved until you review and confirm below."
                : "No AI key is configured on the server, so the file is parsed locally with pattern matching. Nothing is saved until you review and confirm below."}
          </p>
        </CardContent>
      </Card>

      {rows && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Review {rows.length} extracted transaction(s)
              {methodUsed && (
                <Badge variant="outline">Parsed with {methodUsed === "claude" ? "Claude AI" : "local parser"}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <MobileList label="Extracted transactions">
              {rows.map((row, index) => (
                <MobileListRow
                  key={index}
                  leading={
                    <Checkbox
                      checked={row.include}
                      onCheckedChange={(checked) => updateRow(index, { include: checked })}
                      aria-label={`Include ${row.description}`}
                    />
                  }
                  title={row.description}
                  subtitle={formatDate(row.date)}
                  trailing={<Amount value={row.amount} type={row.type} />}
                >
                  {renderCategoryPicker(row, index, "w-full")}
                  {row.isDuplicate && (
                    <Badge variant="outline" className="self-start">
                      Possible duplicate
                    </Badge>
                  )}
                </MobileListRow>
              ))}
            </MobileList>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-0">Include</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Checkbox
                          checked={row.include}
                          onCheckedChange={(checked) => updateRow(index, { include: checked })}
                          aria-label={`Include ${row.description}`}
                        />
                      </TableCell>
                      <TableCell>{formatDate(row.date)}</TableCell>
                      <TableCell>{row.description}</TableCell>
                      <TableCell>
                        <TransactionTypeBadge type={row.type} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Amount value={row.amount} type={row.type} />
                      </TableCell>
                      <TableCell>
                        {renderCategoryPicker(row, index)}
                      </TableCell>
                      <TableCell>{row.isDuplicate && <Badge variant="outline">Possible duplicate</Badge>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div>
              <Button onClick={handleImport} disabled={includedCount === 0 || importing}>
                {importing ? "Importing..." : `Import ${includedCount} transaction(s)`}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
