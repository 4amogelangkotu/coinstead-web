import { Badge } from "@/components/ui/badge";
import type { TransactionType } from "@/lib/types";

const LABELS: Record<TransactionType, string> = {
  INCOME: "Income",
  EXPENSE: "Expense",
  TRANSFER: "Transfer",
};

export function TransactionTypeBadge({ type }: { type: TransactionType }) {
  const variant = type === "EXPENSE" ? "destructive" : type === "INCOME" ? "success" : "outline";
  return <Badge variant={variant}>{LABELS[type]}</Badge>;
}
