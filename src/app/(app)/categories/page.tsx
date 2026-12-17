"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import type { Category, CategoryRule, CategoryType } from "@/lib/types";
import { removeWithUndo } from "@/lib/undo-delete";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { requiredError, useFormErrors } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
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

const CATEGORY_TYPES: CategoryType[] = ["INCOME", "EXPENSE"];

function categorySortValue(category: Category, key: string): string | number | null {
  switch (key) {
    case "name":
      return category.name.toLowerCase();
    case "type":
      return category.type;
    default:
      return null;
  }
}

function ruleSortValue(rule: CategoryRule, key: string): string | number | null {
  switch (key) {
    case "keyword":
      return rule.keyword.toLowerCase();
    case "category":
      return rule.categoryName.toLowerCase();
    default:
      return null;
  }
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>("EXPENSE");
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({ name: "name" });
  const categorySort = useSort(categories, categorySortValue);
  const categoryPagination = usePagination(categorySort.sortedItems, 10);

  const [rules, setRules] = useState<CategoryRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(true);
  const ruleSort = useSort(rules, ruleSortValue);
  const rulePagination = usePagination(ruleSort.sortedItems, 10);
  const [ruleKeyword, setRuleKeyword] = useState("");
  const [ruleCategoryId, setRuleCategoryId] = useState("");
  const [addingRule, setAddingRule] = useState(false);
  const ruleErrors = useFormErrors({ keyword: "rule-keyword", category: "rule-category" });
  const [generatingRules, setGeneratingRules] = useState(false);

  function categoryName(id: string) {
    return categories.find((c) => c.id === id)?.name ?? "Category";
  }

  function loadCategories() {
    return api.get<Category[]>("/categories").then(setCategories);
  }

  function loadRules() {
    return api.get<CategoryRule[]>("/category-rules").then(setRules);
  }

  useEffect(() => {
    loadCategories().finally(() => setLoading(false));
    loadRules().finally(() => setRulesLoading(false));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (errors.report({ name: requiredError(name, "Enter a name for the category.") })) return;
    setSubmitting(true);
    try {
      await api.post("/categories", { name, type });
      setName("");
      setType("EXPENSE");
      setOpen(false);
      await loadCategories();
      toast.success("Category created");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) errors.report({ name: `${err.message}.` });
      else
        errors.setFormError(
          err instanceof ApiClientError ? err.message : "Couldn't create the category. Check your connection and try again."
        );
    } finally {
      setSubmitting(false);
    }
  }

  function handleDelete(category: Category) {
    removeWithUndo(category, setCategories, {
      message: `${category.name} deleted`,
      commit: () => api.delete(`/categories/${category.id}`),
      errorMessage: "Failed to delete category",
      // The API deletes the category's rules with it.
      onDeleted: () => void loadRules().catch(() => {}),
    });
  }

  async function handleAddRule(e: FormEvent) {
    e.preventDefault();
    const invalid = ruleErrors.report({
      keyword: requiredError(ruleKeyword, "Enter a keyword to look for in descriptions."),
      category: ruleCategoryId ? undefined : "Choose the category to give matching transactions.",
    });
    if (invalid) return;
    setAddingRule(true);
    try {
      await api.post("/category-rules", { keyword: ruleKeyword.trim(), categoryId: ruleCategoryId });
      setRuleKeyword("");
      setRuleCategoryId("");
      await loadRules();
      toast.success("Rule added");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) ruleErrors.report({ keyword: `${err.message}.` });
      else
        ruleErrors.setFormError(
          err instanceof ApiClientError ? err.message : "Couldn't add the rule. Check your connection and try again."
        );
    } finally {
      setAddingRule(false);
    }
  }

  async function handleGenerateRules() {
    setGeneratingRules(true);
    try {
      const result = await api.post<{ created: number }>("/category-rules/generate-from-history", {});
      await loadRules();
      toast.success(
        result.created > 0
          ? `Generated ${result.created} rule${result.created === 1 ? "" : "s"} from your categorized transactions`
          : "No new rules found — your categorized transactions didn't have any recurring, unambiguous keywords left"
      );
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to generate rules");
    } finally {
      setGeneratingRules(false);
    }
  }

  function handleDeleteRule(rule: CategoryRule) {
    removeWithUndo(rule, setRules, {
      message: `Rule ${rule.keyword} deleted`,
      commit: () => api.delete(`/category-rules/${rule.id}`),
      errorMessage: "Failed to delete rule",
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Categories</h1>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) errors.reset();
          }}
        >
          <DialogTrigger render={<Button />}>New category</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New category</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} noValidate className="flex flex-col gap-4">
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
                />
                <FieldError fieldId="name">{errors.fieldErrors.name}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="category-form-type">Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as CategoryType)}>
                  <SelectTrigger id="category-form-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
        <LoadingState />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <SortableTableHead sortKey="name" activeKey={categorySort.sortKey} direction={categorySort.direction} onSort={categorySort.toggleSort}>
                Name
              </SortableTableHead>
              <SortableTableHead sortKey="type" activeKey={categorySort.sortKey} direction={categorySort.direction} onSort={categorySort.toggleSort}>
                Type
              </SortableTableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {categoryPagination.pageItems.map((category) => (
              <TableRow key={category.id}>
                <TableCell className="font-medium whitespace-normal">{category.name}</TableCell>
                <TableCell>
                  <Badge variant={category.type === "EXPENSE" ? "destructive" : "success"}>
                    {category.type === "EXPENSE" ? (
                      <ArrowDownLeft />
                    ) : (
                      <ArrowUpRight />
                    )}
                    {category.type === "EXPENSE" ? "Expense" : "Income"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" aria-label={`Delete ${category.name}`} onClick={() => handleDelete(category)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {categories.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground">
                  No categories yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}

      <PaginationControls
        page={categoryPagination.page}
        totalPages={categoryPagination.totalPages}
        total={categoryPagination.total}
        pageSize={categoryPagination.pageSize}
        onPageChange={categoryPagination.setPage}
        onPageSizeChange={categoryPagination.setPageSize}
      />

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Auto-categorization rules</CardTitle>
            <CardDescription>
              When a statement import sees a description containing a keyword below, it assigns that category directly —
              ahead of the built-in guesses — so recurring merchants and codes (e.g. &quot;PayShap&quot;, &quot;SSD Other Chq
              WDL&quot;) categorize themselves on future imports.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={generatingRules}
            onClick={handleGenerateRules}
          >
            {generatingRules ? "Generating..." : "Generate from history"}
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={handleAddRule} noValidate className="flex flex-col gap-2">
            {/* Top-aligned, so a message under one field doesn't push the button out of line. */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="rule-keyword">Keyword</Label>
                <Input
                  {...ruleErrors.fieldProps("keyword")}
                  placeholder="e.g. PayShap"
                  value={ruleKeyword}
                  onChange={(e) => {
                    setRuleKeyword(e.target.value);
                    ruleErrors.clear("keyword");
                  }}
                />
                <FieldError fieldId="rule-keyword">{ruleErrors.fieldErrors.keyword}</FieldError>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="rule-category">Category</Label>
                <Select
                  value={ruleCategoryId}
                  onValueChange={(v) => {
                    setRuleCategoryId(v ?? "");
                    ruleErrors.clear("category");
                  }}
                  required
                >
                  <SelectTrigger {...ruleErrors.fieldProps("category")} className="w-full">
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
                <FieldError fieldId="rule-category">{ruleErrors.fieldErrors.category}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                {/* Stands in for a label, so the button lines up with the fields. */}
                <span aria-hidden className="hidden text-sm leading-none sm:block">
                  &nbsp;
                </span>
                <Button type="submit" disabled={addingRule}>
                  {addingRule ? "Adding..." : "Add rule"}
                </Button>
              </div>
            </div>
            <FormError>{ruleErrors.formError}</FormError>
          </form>

          {rulesLoading ? (
            <LoadingState />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead sortKey="keyword" activeKey={ruleSort.sortKey} direction={ruleSort.direction} onSort={ruleSort.toggleSort}>
                    Keyword
                  </SortableTableHead>
                  <SortableTableHead sortKey="category" activeKey={ruleSort.sortKey} direction={ruleSort.direction} onSort={ruleSort.toggleSort}>
                    Category
                  </SortableTableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rulePagination.pageItems.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell className="font-medium whitespace-normal">{rule.keyword}</TableCell>
                    <TableCell className="whitespace-normal">{rule.categoryName}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" aria-label={`Delete rule ${rule.keyword}`} onClick={() => handleDeleteRule(rule)}>
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {rules.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No rules yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          <PaginationControls
            page={rulePagination.page}
            totalPages={rulePagination.totalPages}
            total={rulePagination.total}
            pageSize={rulePagination.pageSize}
            onPageChange={rulePagination.setPage}
            onPageSizeChange={rulePagination.setPageSize}
          />
        </CardContent>
      </Card>
    </div>
  );
}
