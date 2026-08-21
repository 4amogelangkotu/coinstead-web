export function formatCurrency(value: number | string) {
  const amount = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(amount);
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function budgetIndicatorClass(percentUsed: number): string {
  if (percentUsed >= 100) return "bg-destructive";
  if (percentUsed >= 80) return "bg-amber-500 dark:bg-amber-400";
  return "bg-primary";
}
