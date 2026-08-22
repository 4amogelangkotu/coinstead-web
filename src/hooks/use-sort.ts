"use client";

import { useMemo, useState } from "react";
import type { SortDirection } from "@/components/sortable-table-head";

export function useSort<T>(
  items: T[],
  getValue: (item: T, key: string) => string | number | null,
  initialKey: string | null = null
) {
  const [sortKey, setSortKey] = useState<string | null>(initialKey);
  const [direction, setDirection] = useState<SortDirection>("asc");

  function toggleSort(key: string) {
    if (sortKey === key) {
      setDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setDirection("asc");
    }
  }

  const sortedItems = useMemo(() => {
    if (!sortKey) return items;

    const withDirection = direction === "asc" ? 1 : -1;
    return [...items].sort((a, b) => {
      const av = getValue(a, sortKey);
      const bv = getValue(b, sortKey);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "string" && typeof bv === "string") {
        return av.localeCompare(bv) * withDirection;
      }
      if (av < bv) return -1 * withDirection;
      if (av > bv) return 1 * withDirection;
      return 0;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, sortKey, direction]);

  return { sortKey, direction, toggleSort, sortedItems };
}
