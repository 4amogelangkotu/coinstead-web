import type { AccountType } from "@/lib/types";

// Mirrors the API's LIABILITY_ACCOUNT_TYPES (src/utils/accountLiability.ts).
export const LIABILITY_ACCOUNT_TYPES: AccountType[] = ["CREDIT_CARD", "CREDIT_ACCOUNT"];

export function isLiabilityAccountType(type: AccountType): boolean {
  return LIABILITY_ACCOUNT_TYPES.includes(type);
}
