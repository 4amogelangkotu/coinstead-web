"use client";

import { useEffect, useRef, useState } from "react";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

/** The id of the message under a field, which the field points to with aria-describedby. */
export const errorId = (fieldId: string) => `${fieldId}-error`;

/** A loose check, so the message helps before the API's own check runs. */
export const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** `message` when the value is blank, so: requiredError(name, "Enter a name."). */
export const requiredError = (value: string, message: string) => (value.trim() ? undefined : message);

/**
 * For an amount field. Required and above 0 by default; `optional` allows it blank,
 * `allowZero` allows 0. (A number input that holds something unreadable reports "".)
 */
export function amountError(value: string, { optional = false, allowZero = false } = {}) {
  if (!value.trim()) return optional ? undefined : "Enter an amount.";
  const n = Number(value);
  if (!Number.isFinite(n)) return "Enter a number.";
  if (allowZero ? n < 0 : n <= 0) return allowZero ? "Enter 0 or more." : "Enter an amount greater than 0.";
  return undefined;
}

/** For an optional whole number from `min` to `max`, such as a day of the month. */
export function wholeNumberError(value: string, min: number, max: number) {
  if (!value.trim()) return undefined;
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? undefined : `Enter a whole number from ${min} to ${max}.`;
}

/**
 * Errors shown under a form's fields, instead of in a toast that disappears.
 *
 * `fieldIds` maps each field to its element id, in the order the form shows them.
 * `report()` shows a set of errors and moves focus to the first field that has one,
 * so a screen reader reads that field's label, "invalid" and its message together.
 * `formError` is for an error that belongs to no one field (a server error, say):
 * render it with <FormError>, which announces it.
 */
export function useFormErrors<K extends string>(fieldIds: Record<K, string>) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<K>>({});
  const [formError, setFormError] = useState<string | null>(null);
  // Focus waits for the render that attaches aria-describedby, so the message is read out with the field.
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  /** Shows these field errors, focusing the first. Returns true if there were any. */
  function report(errors: FieldErrors<K>) {
    setFieldErrors(errors);
    setFormError(null);
    const first = (Object.keys(fieldIds) as K[]).find((k) => errors[k]);
    if (first) pendingFocus.current = fieldIds[first];
    return first !== undefined;
  }

  /** Clears one field's error, as the user changes that field. */
  function clear(field: K) {
    setFieldErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }

  function reset() {
    setFieldErrors({});
    setFormError(null);
  }

  /** The id, aria-invalid and aria-describedby to spread on a field. `hintId` is a hint that is always shown. */
  function fieldProps(field: K, hintId?: string) {
    const id = fieldIds[field];
    const invalid = Boolean(fieldErrors[field]);
    const describedBy = [hintId, invalid ? errorId(id) : undefined].filter(Boolean).join(" ");
    return {
      id,
      "aria-invalid": invalid || undefined,
      "aria-describedby": describedBy || undefined,
    };
  }

  return { fieldErrors, formError, setFormError, report, clear, reset, fieldProps };
}
