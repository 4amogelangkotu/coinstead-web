"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Laptop, Moon, Sun } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { CURRENCIES } from "@/lib/format";
import { useAuth } from "@/context/auth-context";
import type { CurrencyCode, User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, updateUser } = useAuth();
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function handleCurrencyChange(currency: string | null) {
    if (!currency) return;
    setSavingCurrency(true);
    try {
      const updated = await api.patch<User>("/users/me", { currency: currency as CurrencyCode });
      updateUser(updated);
      toast.success("Currency updated");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to update currency");
    } finally {
      setSavingCurrency(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const data = await api.get<unknown>("/users/me/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `budgeting-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to export data");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose how the app looks.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <Button
                  key={option.value}
                  variant={theme === option.value ? "default" : "outline"}
                  onClick={() => setTheme(option.value)}
                  className="flex-1"
                >
                  <Icon />
                  {option.label}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Currency</CardTitle>
          <CardDescription>Amounts across the app will be shown in this currency.</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={user?.currency ?? "ZAR"} onValueChange={handleCurrencyChange} disabled={savingCurrency}>
            <SelectTrigger className="w-full sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Export your data</CardTitle>
          <CardDescription>
            Download every account, category, transaction, budget, and recurring transaction as a JSON file.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            {exporting ? "Preparing export..." : "Download my data"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
