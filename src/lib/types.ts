export type AccountType = "CHECKING" | "SAVINGS" | "CREDIT_CARD" | "CASH" | "INVESTMENT" | "CREDIT_ACCOUNT";
export type CategoryType = "INCOME" | "EXPENSE";
export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER";
export type BudgetPeriod = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY" | "CUSTOM";
export type RecurringFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export type CurrencyCode = "ZAR" | "USD" | "EUR" | "GBP" | "AUD" | "CAD" | "NGN" | "KES" | "INR" | "JPY";

export interface User {
  id: string;
  email: string;
  name: string;
  currency?: CurrencyCode;
  budgetCycleStartDay?: number;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: string;
  creditLimit: string | null;
  minimumPayment: string | null;
  paymentDueDay: number | null;
  interestRate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NetWorth {
  netWorth: number;
  totalAssets: number;
  totalLiabilities: number;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  createdAt: string;
}

export interface CategoryRule {
  id: string;
  keyword: string;
  categoryId: string;
  categoryName: string;
  createdAt: string;
}

export type TransferDirection = "IN" | "OUT";

export interface Transaction {
  id: string;
  accountId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: string;
  description: string | null;
  date: string;
  createdAt: string;
  transferGroupId?: string | null;
  transferDirection?: TransferDirection | null;
}

export interface TransactionPage {
  items: Transaction[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Budget {
  id: string;
  name: string;
  description: string | null;
  categories: { id: string; name: string }[];
  amount: string;
  period: BudgetPeriod;
  startDate: string;
  endDate: string | null;
  /** False until startDate: nothing is counted yet, and currentPeriod is the first period it will count. */
  started: boolean;
  currentPeriod: { start: string; end: string };
  spent: number;
  remaining: number;
  percentUsed: number;
}

export interface SavingsGoal {
  id: string;
  accountId: string;
  accountName: string;
  name: string;
  targetAmount: number;
  targetDate: string | null;
  createdAt: string;
  /** Set aside for this goal. Null = it counts what the account holds beyond other goals' allocations. */
  allocatedAmount: number | null;
  /** Several goals on the account have no allocation, so this one counts 0 until it gets one. */
  needsAllocation: boolean;
  /** The account's allocations add up to more than its balance. */
  overAllocated: boolean;
  currentAmount: number;
  percentUsed: number;
  remaining: number;
  reached: boolean;
  monthsRemaining: number | null;
  requiredMonthlyContribution: number | null;
  onTrack: boolean | null;
}

export interface RecurringTransaction {
  id: string;
  accountId: string;
  /** TRANSFER rules only: the destination account. Null on a transfer rule means it can't run. */
  toAccountId: string | null;
  categoryId: string | null;
  type: TransactionType;
  amount: string;
  description: string | null;
  frequency: RecurringFrequency;
  nextRunDate: string;
  /** Day of month monthly/yearly rules land on, clamped in shorter months. */
  anchorDay: number | null;
  active: boolean;
}

export interface RunRecurringResult {
  created: number;
  skipped: { id: string; reason: string }[];
}

export interface ShoppingListItem {
  id: string;
  name: string;
  estimatedPrice: number | null;
  checked: boolean;
  createdAt: string;
}

export interface ShoppingList {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  items: ShoppingListItem[];
  itemCount: number;
  checkedCount: number;
  estimatedTotal: number;
}

export interface SpendByCategory {
  categoryId: string | null;
  categoryName: string;
  total: number;
}

export interface MonthlySummary {
  month: string;
  income: number;
  expense: number;
  net: number;
}

export interface StatementTransactionPreview {
  date: string;
  description: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  categoryId: string | null;
  categoryName: string | null;
  isNewCategory: boolean;
  isDuplicate: boolean;
}

export type StatementParseMethod = "auto" | "claude" | "local";

export interface StatementParseResult {
  accountId: string;
  method: "claude" | "local";
  transactions: StatementTransactionPreview[];
}

export interface StatementImportCapabilities {
  aiAvailable: boolean;
}
