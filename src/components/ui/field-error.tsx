import type { ReactNode } from "react";
import { errorId } from "@/lib/form-errors";
import { cn } from "@/lib/utils";

/** The message under a field. The field points to it with aria-describedby (see useFormErrors). */
export function FieldError({ fieldId, children }: { fieldId: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={errorId(fieldId)} className="text-sm text-destructive">
      {children}
    </p>
  );
}

/** An error for the whole form, such as one from the server. role="alert" has screen readers announce it. */
export function FormError({ children, className }: { children?: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={cn("rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive", className)}
    >
      {children}
    </p>
  );
}
