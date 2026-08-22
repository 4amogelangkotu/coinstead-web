"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ListChecks, Trash2 } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import type { ShoppingList } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    setSubmitting(true);
    try {
      await api.post("/shopping-lists", { name });
      setName("");
      setOpen(false);
      await loadLists();
      toast.success("Shopping list created");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to create shopping list");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(e: MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.delete(`/shopping-lists/${id}`);
      await loadLists();
      toast.success("Shopping list deleted");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to delete shopping list");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Shopping lists</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}>New list</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New shopping list</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="list-name">Name</Label>
                <Input
                  id="list-name"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Groceries"
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={submitting || !name.trim()}>
                  {submitting ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : lists.length === 0 ? (
        <p className="text-muted-foreground">No shopping lists yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pagination.pageItems.map((list) => (
            <Link key={list.id} href={`/shopping/${list.id}`} className="block">
              <Card className="h-full transition-colors hover:border-primary/40">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-base">
                    <span className="flex items-center gap-2">
                      <ListChecks className="size-4 text-muted-foreground" />
                      {list.name}
                    </span>
                    <Button variant="ghost" size="icon" onClick={(e) => handleDelete(e, list.id)}>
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
            </Link>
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
