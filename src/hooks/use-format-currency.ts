"use client";

import { useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import { formatCurrency } from "@/lib/format";

export function useFormatCurrency() {
  const { user } = useAuth();
  const currency = user?.currency ?? "ZAR";

  return useCallback((value: number | string) => formatCurrency(value, currency), [currency]);
}
