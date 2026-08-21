export const CURRENCIES = [
  { code: "ZAR", label: "South African Rand (ZAR)" },
  { code: "USD", label: "US Dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "AUD", label: "Australian Dollar (AUD)" },
  { code: "CAD", label: "Canadian Dollar (CAD)" },
  { code: "NGN", label: "Nigerian Naira (NGN)" },
  { code: "KES", label: "Kenyan Shilling (KES)" },
  { code: "INR", label: "Indian Rupee (INR)" },
  { code: "JPY", label: "Japanese Yen (JPY)" },
] as const;

const CURRENCY_LOCALES: Record<string, string> = {
  ZAR: "en-ZA",
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
  AUD: "en-AU",
  CAD: "en-CA",
  NGN: "en-NG",
  KES: "en-KE",
  INR: "en-IN",
  JPY: "ja-JP",
};

export function formatCurrency(value: number | string, currency: string = "ZAR") {
  const amount = typeof value === "string" ? Number(value) : value;
  const locale = CURRENCY_LOCALES[currency] ?? "en-US";
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function budgetIndicatorClass(percentUsed: number): string {
  if (percentUsed >= 100) return "bg-destructive";
  if (percentUsed >= 80) return "bg-amber-500 dark:bg-amber-400";
  return "bg-primary";
}
