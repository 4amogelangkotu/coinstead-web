import { Banknote, CreditCard, Landmark, LineChart, PiggyBank, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AccountType } from "@/lib/types";
import { isLiabilityAccountType } from "@/lib/accounts";

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING: "Checking",
  SAVINGS: "Savings",
  CREDIT_CARD: "Credit card",
  CASH: "Cash",
  INVESTMENT: "Investment",
  CREDIT_ACCOUNT: "Credit account",
};

const ICONS: Record<AccountType, typeof Landmark> = {
  CHECKING: Landmark,
  SAVINGS: PiggyBank,
  CREDIT_CARD: CreditCard,
  CASH: Banknote,
  INVESTMENT: LineChart,
  CREDIT_ACCOUNT: Store,
};

export function AccountTypeIcon({ type, className }: { type: AccountType; className?: string }) {
  const Icon = ICONS[type];
  const liability = isLiabilityAccountType(type);
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        liability ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
        className
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}
