"use client";

import { useMemo, useState } from "react";
import { useFormatCurrency } from "@/hooks/use-format-currency";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface YearlyBreakdown {
  year: number;
  principalPaid: number;
  interestPaid: number;
  balance: number;
}

function buildYearlySchedule(principal: number, monthlyRate: number, months: number, monthlyPayment: number): YearlyBreakdown[] {
  let balance = principal;
  let yearPrincipal = 0;
  let yearInterest = 0;
  const rows: YearlyBreakdown[] = [];

  for (let m = 1; m <= months; m++) {
    const interestPortion = balance * monthlyRate;
    let principalPortion = monthlyPayment - interestPortion;
    if (m === months) principalPortion = balance;
    balance = Math.max(0, balance - principalPortion);
    yearPrincipal += principalPortion;
    yearInterest += interestPortion;

    if (m % 12 === 0 || m === months) {
      rows.push({ year: Math.ceil(m / 12), principalPaid: yearPrincipal, interestPaid: yearInterest, balance });
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  return rows;
}

export function LoanCalculator() {
  const formatCurrency = useFormatCurrency();
  const [amount, setAmount] = useState("250000");
  const [rate, setRate] = useState("11.5");
  const [years, setYears] = useState("20");

  const result = useMemo(() => {
    const principal = Number(amount);
    const annualRate = Number(rate);
    const termYears = Number(years);
    const months = Math.round(termYears * 12);

    if (!principal || principal <= 0 || !termYears || termYears <= 0 || Number.isNaN(annualRate) || annualRate < 0) {
      return null;
    }

    const monthlyRate = annualRate / 100 / 12;
    const monthlyPayment =
      monthlyRate === 0
        ? principal / months
        : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);

    const totalPaid = monthlyPayment * months;
    const totalInterest = totalPaid - principal;
    const schedule = buildYearlySchedule(principal, monthlyRate, months, monthlyPayment);

    return { monthlyPayment, totalPaid, totalInterest, schedule };
  }, [amount, rate, years]);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="loan-amount">Loan amount</Label>
            <Input id="loan-amount" type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="loan-rate">Interest rate (% per year)</Label>
            <Input id="loan-rate" type="number" inputMode="decimal" min="0" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="loan-years">Term (years)</Label>
            <Input id="loan-years" type="number" inputMode="decimal" min="0" step="0.5" value={years} onChange={(e) => setYears(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {result ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent>
                <p className="text-sm text-muted-foreground">Monthly payment</p>
                <p className="text-2xl font-semibold">{formatCurrency(result.monthlyPayment)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-sm text-muted-foreground">Total interest</p>
                <p className="text-2xl font-semibold text-destructive">{formatCurrency(result.totalInterest)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-sm text-muted-foreground">Total repaid</p>
                <p className="text-2xl font-semibold">{formatCurrency(result.totalPaid)}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent>
              <p className="mb-3 text-sm font-medium">Yearly breakdown</p>
              <div className="max-h-72 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Year</TableHead>
                      <TableHead className="text-right">Principal paid</TableHead>
                      <TableHead className="text-right">Interest paid</TableHead>
                      <TableHead className="text-right">Remaining balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.schedule.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell>{row.year}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.principalPaid)}</TableCell>
                        <TableCell className="text-right text-destructive">{formatCurrency(row.interestPaid)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.balance)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Enter a loan amount, interest rate, and term to see the breakdown.</p>
      )}
    </div>
  );
}
