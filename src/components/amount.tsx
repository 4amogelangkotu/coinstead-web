"use client";

import { useFormatCurrency } from "@/hooks/use-format-currency";
import { cn } from "@/lib/utils";
import type { TransactionType } from "@/lib/types";

const COLOR_CLASS: Record<TransactionType, string> = {
  INCOME: "text-primary",
  EXPENSE: "text-destructive",
  TRANSFER: "text-foreground",
};

const PREFIX: Record<TransactionType, string> = {
  INCOME: "+",
  EXPENSE: "−",
  TRANSFER: "",
};

export function Amount({
  value,
  type,
  className,
}: {
  value: number | string;
  type: TransactionType;
  className?: string;
}) {
  const formatCurrency = useFormatCurrency();
  return (
    <span className={cn("font-medium tabular-nums", COLOR_CLASS[type], className)}>
      {PREFIX[type]}
      {formatCurrency(value)}
    </span>
  );
}
