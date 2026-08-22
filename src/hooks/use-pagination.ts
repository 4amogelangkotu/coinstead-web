"use client";

import { useMemo, useState } from "react";

export function usePagination<T>(items: T[], initialPageSize: number) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);

  const pageItems = useMemo(
    () => items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [items, currentPage, pageSize]
  );

  function setPageSize(size: number) {
    setPageSizeState(size);
    setPage(1);
  }

  return { page: currentPage, setPage, pageSize, setPageSize, totalPages, total, pageItems };
}
