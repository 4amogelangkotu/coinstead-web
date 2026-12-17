"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SortDirection = "asc" | "desc";

export function SortableTableHead({
  children,
  sortKey,
  activeKey,
  direction,
  onSort,
  className,
  align = "left",
}: {
  children: ReactNode;
  sortKey: string;
  activeKey: string | null;
  direction: SortDirection;
  onSort: (key: string) => void;
  className?: string;
  align?: "left" | "right";
}) {
  const isActive = activeKey === sortKey;
  const Icon = isActive ? (direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;

  return (
    <TableHead
      className={className}
      aria-sort={isActive ? (direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "flex items-center gap-1 hover:text-foreground",
          align === "right" && "ml-auto flex-row-reverse",
          isActive ? "font-medium text-foreground" : "text-muted-foreground"
        )}
      >
        {children}
        <Icon aria-hidden className={cn("size-3.5", !isActive && "opacity-40")} />
      </button>
    </TableHead>
  );
}
