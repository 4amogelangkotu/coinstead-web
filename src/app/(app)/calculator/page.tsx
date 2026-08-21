"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SimpleCalculator } from "@/components/calculators/simple-calculator";
import { LoanCalculator } from "@/components/calculators/loan-calculator";
import { SavingsGoalCalculator } from "@/components/calculators/savings-goal-calculator";
import { BudgetSplitCalculator } from "@/components/calculators/budget-split-calculator";

export default function CalculatorPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Calculator</h1>

      <Tabs defaultValue="simple">
        <TabsList className="w-full sm:w-fit">
          <TabsTrigger value="simple">Simple</TabsTrigger>
          <TabsTrigger value="loan">Loan</TabsTrigger>
          <TabsTrigger value="savings">Savings goal</TabsTrigger>
          <TabsTrigger value="budget">50/30/20 budget</TabsTrigger>
        </TabsList>
        <TabsContent value="simple">
          <SimpleCalculator />
        </TabsContent>
        <TabsContent value="loan">
          <LoanCalculator />
        </TabsContent>
        <TabsContent value="savings">
          <SavingsGoalCalculator />
        </TabsContent>
        <TabsContent value="budget">
          <BudgetSplitCalculator />
        </TabsContent>
      </Tabs>
    </div>
  );
}
