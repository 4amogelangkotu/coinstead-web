"use client";

import { useFormatCurrency } from "@/hooks/use-format-currency";
import { cn } from "@/lib/utils";
import type { TransactionType, TransferDirection } from "@/lib/types";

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

const TRANSFER_COLOR_CLASS: Record<TransferDirection, string> = {
  IN: "text-primary",
  OUT: "text-destructive",
};

const TRANSFER_PREFIX: Record<TransferDirection, string> = {
  IN: "+",
  OUT: "−",
};

export function Amount({
  value,
  type,
  transferDirection,
  className,
}: {
  value: number | string;
  type: TransactionType;
  transferDirection?: TransferDirection | null;
  className?: string;
}) {
  const formatCurrency = useFormatCurrency();
  const colorClass = type === "TRANSFER" && transferDirection ? TRANSFER_COLOR_CLASS[transferDirection] : COLOR_CLASS[type];
  const prefix = type === "TRANSFER" && transferDirection ? TRANSFER_PREFIX[transferDirection] : PREFIX[type];
  return (
    <span className={cn("font-medium tabular-nums", colorClass, className)}>
      {prefix}
      {formatCurrency(value)}
    </span>
  );
}
