"use client";

import { useEffect, useRef, useState } from "react";

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

/** The id of the message under a field, which the field points to with aria-describedby. */
export const errorId = (fieldId: string) => `${fieldId}-error`;

/** A loose check, so the message helps before the API's own check runs. */
export const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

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
