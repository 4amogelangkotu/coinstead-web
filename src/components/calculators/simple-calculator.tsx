"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Operator = "+" | "-" | "×" | "÷";

function calculate(a: number, b: number, op: Operator): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "×":
      return a * b;
    case "÷":
      return b === 0 ? NaN : a / b;
  }
}

function formatDisplay(value: string): string {
  const num = Number(value);
  if (Number.isNaN(num)) return "Error";
  if (!Number.isFinite(num)) return "Error";
  return value.length > 14 ? num.toPrecision(10).replace(/\.?0+$/, "") : value;
}

export function SimpleCalculator() {
  const [display, setDisplay] = useState("0");
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);

  function inputDigit(digit: string) {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === "0" ? digit : display + digit);
    }
  }

  function inputDecimal() {
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes(".")) setDisplay(display + ".");
  }

  function clear() {
    setDisplay("0");
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  }

  function toggleSign() {
    if (display !== "0") setDisplay(String(Number(display) * -1));
  }

  function inputPercent() {
    setDisplay(String(Number(display) / 100));
  }

  function performOperation(nextOperator: Operator) {
    const inputValue = Number(display);

    if (previousValue === null) {
      setPreviousValue(inputValue);
    } else if (operator) {
      const result = calculate(previousValue, inputValue, operator);
      setDisplay(String(result));
      setPreviousValue(result);
    }

    setWaitingForOperand(true);
    setOperator(nextOperator);
  }

  function handleEquals() {
    const inputValue = Number(display);
    if (previousValue !== null && operator) {
      const result = calculate(previousValue, inputValue, operator);
      setDisplay(String(result));
      setPreviousValue(null);
      setOperator(null);
      setWaitingForOperand(true);
    }
  }

  const keys: Array<{ label: string; onClick: () => void; variant?: "outline" | "secondary" | "default"; span?: 2 }> = [
    { label: "C", onClick: clear, variant: "secondary" },
    { label: "±", onClick: toggleSign, variant: "secondary" },
    { label: "%", onClick: inputPercent, variant: "secondary" },
    { label: "÷", onClick: () => performOperation("÷"), variant: "default" },
    { label: "7", onClick: () => inputDigit("7") },
    { label: "8", onClick: () => inputDigit("8") },
    { label: "9", onClick: () => inputDigit("9") },
    { label: "×", onClick: () => performOperation("×"), variant: "default" },
    { label: "4", onClick: () => inputDigit("4") },
    { label: "5", onClick: () => inputDigit("5") },
    { label: "6", onClick: () => inputDigit("6") },
    { label: "-", onClick: () => performOperation("-"), variant: "default" },
    { label: "1", onClick: () => inputDigit("1") },
    { label: "2", onClick: () => inputDigit("2") },
    { label: "3", onClick: () => inputDigit("3") },
    { label: "+", onClick: () => performOperation("+"), variant: "default" },
    { label: "0", onClick: () => inputDigit("0"), span: 2 },
    { label: ".", onClick: inputDecimal },
    { label: "=", onClick: handleEquals, variant: "default" },
  ];

  return (
    <Card className="mx-auto w-full max-w-xs">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col items-end justify-end rounded-lg bg-muted px-4 py-6">
          {operator && (
            <span className="text-sm text-muted-foreground">
              {previousValue} {operator}
            </span>
          )}
          <span className="w-full truncate text-right text-4xl font-semibold tabular-nums">
            {formatDisplay(display)}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {keys.map((key) => (
            <Button
              key={key.label}
              variant={key.variant ?? "outline"}
              onClick={key.onClick}
              className={cn("h-12 text-lg", key.span === 2 && "col-span-2")}
            >
              {key.label}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
