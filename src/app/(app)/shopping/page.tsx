"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ListChecks, Trash2 } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import type { ShoppingList } from "@/lib/types";
import { removeWithUndo } from "@/lib/undo-delete";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { requiredError, useFormErrors } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PaginationControls } from "@/components/pagination-controls";
import { usePagination } from "@/hooks/use-pagination";

export default function ShoppingListsPage() {
  const formatCurrency = useFormatCurrency();
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const pagination = usePagination(lists, 9);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({ name: "list-name" });
  const [name, setName] = useState("");

  function loadLists() {
    return api.get<ShoppingList[]>("/shopping-lists").then(setLists);
  }

  useEffect(() => {
    loadLists()
      .catch((err) => toast.error(err instanceof ApiClientError ? err.message : "Failed to load shopping lists"))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (errors.report({ name: requiredError(name, "Enter a name for the list.") })) return;
    setSubmitting(true);
    try {
      await api.post("/shopping-lists", { name });
      setName("");
      setOpen(false);
      await loadLists();
      toast.success("Shopping list created");
    } catch (err) {
      errors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't create the list. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleDelete(e: MouseEvent, list: ShoppingList) {
    e.preventDefault();
    e.stopPropagation();
    removeWithUndo(list, setLists, {
      message: `${list.name} deleted`,
      commit: () => api.delete(`/shopping-lists/${list.id}`),
      errorMessage: "Failed to delete shopping list",
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Shopping lists</h1>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) errors.reset();
          }}
        >
          <DialogTrigger render={<Button />}>New list</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New shopping list</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="list-name">Name</Label>
                <Input
                  {...errors.fieldProps("name")}
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    errors.clear("name");
                  }}
                  placeholder="Groceries"
                />
                <FieldError fieldId="list-name">{errors.fieldErrors.name}</FieldError>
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
      ) : lists.length === 0 ? (
        <p className="text-muted-foreground">No shopping lists yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagination.pageItems.map((list) => (
            // The list name is the link; its ::after stretches over the whole card so the
            // card stays tappable, while the delete button sits above it, outside the link.
            <Card
              key={list.id}
              className="relative h-full transition-colors focus-within:border-primary/40 hover:border-primary/40"
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <ListChecks className="size-4 text-muted-foreground" />
                    <Link
                      href={`/shopping/${list.id}`}
                      className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                    >
                      {list.name}
                    </Link>
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative z-10"
                    aria-label={`Delete ${list.name}`}
                    onClick={(e) => handleDelete(e, list)}
                  >
                    <Trash2 />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                <p className="text-sm text-muted-foreground">
                  {list.itemCount === 0
                    ? "No items yet"
                    : `${list.checkedCount} of ${list.itemCount} checked off`}
                </p>
                {list.estimatedTotal > 0 && (
                  <p className="text-sm font-medium">{formatCurrency(list.estimatedTotal)} estimated</p>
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
