"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { cn } from "@/lib/utils";
import type { ShoppingList, ShoppingListItem } from "@/lib/types";
import { deleteWithUndo, reinsert } from "@/lib/undo-delete";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { amountError, requiredError, useFormErrors } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function ShoppingListDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const formatCurrency = useFormatCurrency();

  const [list, setList] = useState<ShoppingList | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [addingItem, setAddingItem] = useState(false);
  const itemErrors = useFormErrors({ name: "item-name", price: "item-price" });

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);
  const renameErrors = useFormErrors({ name: "rename-value" });

  function loadList() {
    return api.get<ShoppingList>(`/shopping-lists/${id}`).then(setList);
  }

  useEffect(() => {
    loadList()
      .catch((err) => {
        if (err instanceof ApiClientError && err.status === 404) setNotFound(true);
        else toast.error(err instanceof ApiClientError ? err.message : "Failed to load shopping list");
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAddItem(e: FormEvent) {
    e.preventDefault();
    const invalid = itemErrors.report({
      name: requiredError(itemName, "Enter an item."),
      price: amountError(itemPrice, { optional: true, allowZero: true }),
    });
    if (invalid) return;
    setAddingItem(true);
    try {
      const updated = await api.post<ShoppingList>(`/shopping-lists/${id}/items`, {
        name: itemName.trim(),
        estimatedPrice: itemPrice ? Number(itemPrice) : undefined,
      });
      setList(updated);
      setItemName("");
      setItemPrice("");
    } catch (err) {
      itemErrors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't add the item. Check your connection and try again."
      );
    } finally {
      setAddingItem(false);
    }
  }

  async function handleToggleChecked(itemId: string, checked: boolean) {
    if (!list) return;
    const previous = list;
    setList({ ...list, items: list.items.map((i) => (i.id === itemId ? { ...i, checked } : i)) });
    try {
      const updated = await api.patch<ShoppingList>(`/shopping-lists/${id}/items/${itemId}`, { checked });
      setList(updated);
    } catch (err) {
      setList(previous);
      toast.error(err instanceof ApiClientError ? err.message : "Failed to update item");
    }
  }

  function handleDeleteItem(item: ShoppingListItem) {
    let index = -1;
    deleteWithUndo({
      message: `${item.name} removed`,
      hide: () =>
        setList((prev) => {
          if (!prev) return prev;
          index = prev.items.findIndex((i) => i.id === item.id);
          return { ...prev, items: prev.items.filter((i) => i.id !== item.id) };
        }),
      restore: () => setList((prev) => prev && { ...prev, items: reinsert(prev.items, item, index) }),
      commit: () => api.delete(`/shopping-lists/${id}/items/${item.id}`),
      errorMessage: "Failed to delete item",
    });
  }

  async function handleClearChecked() {
    try {
      const updated = await api.post<ShoppingList>(`/shopping-lists/${id}/items/clear-checked`, {});
      setList(updated);
      toast.success("Checked items cleared");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to clear checked items");
    }
  }

  async function handleRename(e: FormEvent) {
    e.preventDefault();
    if (renameErrors.report({ name: requiredError(renameValue, "Enter a name for the list.") })) return;
    setRenaming(true);
    try {
      const updated = await api.patch<ShoppingList>(`/shopping-lists/${id}`, { name: renameValue.trim() });
      setList(updated);
      setRenameOpen(false);
      toast.success("List renamed");
    } catch (err) {
      renameErrors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't rename the list. Check your connection and try again."
      );
    } finally {
      setRenaming(false);
    }
  }

  if (loading) return <LoadingState />;

  if (notFound || !list) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground">Shopping list not found.</p>
        <Link href="/shopping" className="text-sm text-primary underline">
          Back to shopping lists
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" render={<Link href="/shopping" aria-label="Back to shopping lists" />}>
          <ArrowLeft />
        </Button>
        <h1 className="flex-1 truncate text-2xl font-semibold">{list.name}</h1>
        <Dialog
          open={renameOpen}
          onOpenChange={(o) => {
            setRenameOpen(o);
            if (o) setRenameValue(list.name);
            else renameErrors.reset();
          }}
        >
          <DialogTrigger render={<Button variant="ghost" size="icon" aria-label="Rename list" />}>
            <Pencil />
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename list</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRename} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="rename-value">Name</Label>
                <Input
                  {...renameErrors.fieldProps("name")}
                  required
                  autoFocus
                  value={renameValue}
                  onChange={(e) => {
                    setRenameValue(e.target.value);
                    renameErrors.clear("name");
                  }}
                />
                <FieldError fieldId="rename-value">{renameErrors.fieldErrors.name}</FieldError>
              </div>
              <FormError>{renameErrors.formError}</FormError>
              <DialogFooter>
                <Button type="submit" disabled={renaming}>
                  {renaming ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <form onSubmit={handleAddItem} noValidate className="flex flex-col gap-2">
        <div className="flex gap-2">
          <Input
            {...itemErrors.fieldProps("name")}
            aria-label="Item"
            placeholder="Add an item..."
            value={itemName}
            onChange={(e) => {
              setItemName(e.target.value);
              itemErrors.clear("name");
            }}
            className="flex-1"
            autoFocus
          />
          <Input
            {...itemErrors.fieldProps("price")}
            aria-label="Estimated price (optional)"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="Price"
            value={itemPrice}
            onChange={(e) => {
              setItemPrice(e.target.value);
              itemErrors.clear("price");
            }}
            className="w-24"
          />
          <Button type="submit" disabled={addingItem}>
            Add
          </Button>
        </div>
        <FieldError fieldId="item-name">{itemErrors.fieldErrors.name}</FieldError>
        <FieldError fieldId="item-price">{itemErrors.fieldErrors.price}</FieldError>
        <FormError>{itemErrors.formError}</FormError>
      </form>

      {list.items.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">No items yet. Add your first one above.</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {list.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-3 py-3">
              <Checkbox
                checked={item.checked}
                onCheckedChange={(checked) => handleToggleChecked(item.id, checked === true)}
                className="size-5"
              />
              <span
                className={cn("flex-1 truncate", item.checked && "text-muted-foreground line-through")}
              >
                {item.name}
              </span>
              {item.estimatedPrice != null && (
                <span className={cn("tabular-nums", item.checked && "text-muted-foreground")}>
                  {formatCurrency(item.estimatedPrice)}
                </span>
              )}
              <Button variant="ghost" size="icon" aria-label={`Delete ${item.name}`} onClick={() => handleDeleteItem(item)}>
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between border-t pt-4">
        <Button variant="outline" size="sm" disabled={list.checkedCount === 0} onClick={handleClearChecked}>
          Clear checked ({list.checkedCount})
        </Button>
        <p className="text-sm font-medium">
          {list.itemCount} item{list.itemCount === 1 ? "" : "s"} · {formatCurrency(list.estimatedTotal)} estimated
        </p>
      </div>
    </div>
  );
}
