import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TransactionType } from "@/lib/types";

const CONFIG: Record<TransactionType, { icon: typeof ArrowUpRight; className: string }> = {
  INCOME: { icon: ArrowUpRight, className: "bg-primary/10 text-primary" },
  EXPENSE: { icon: ArrowDownLeft, className: "bg-destructive/10 text-destructive" },
  TRANSFER: { icon: ArrowLeftRight, className: "bg-muted text-muted-foreground" },
};

export function TransactionTypeIcon({ type, className }: { type: TransactionType; className?: string }) {
  const { icon: Icon, className: colorClassName } = CONFIG[type];
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", colorClassName, className)}>
      <Icon className="size-4" />
    </span>
  );
}
