"use client";

import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

// Phone-width stand-ins for the wide tables: a list of tappable rows, each opening a
// details panel from the bottom of the screen. Pages render these below `md` and keep
// their tables from `md` up, so the two never show at once.

export function MobileList({
  label,
  empty,
  className,
  children,
}: {
  label: string;
  empty?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const hasItems = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className={cn("md:hidden", className)}>
      {hasItems ? (
        <ul aria-label={label} className="flex flex-col divide-y rounded-xl border">
          {children}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

// One row. With `onOpen` it is a full-width button showing a chevron; without, it is
// plain content (for rows edited in place, like the import review).
export function MobileListRow({
  leading,
  title,
  subtitle,
  trailing,
  onOpen,
  openLabel,
  children,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onOpen?: () => void;
  openLabel?: string;
  children?: ReactNode;
}) {
  const body = (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="truncate font-medium">{title}</span>
        {/* Hidden commas keep a screen reader from running the parts together. */}
        {subtitle && (
          <span className="truncate text-sm text-muted-foreground">
            <span className="sr-only">, </span>
            {subtitle}
          </span>
        )}
      </span>
      {trailing && (
        <span className="shrink-0 text-right">
          <span className="sr-only">, </span>
          {trailing}
        </span>
      )}
    </>
  );

  return (
    <li>
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={openLabel}
          className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5 outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          {body}
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : (
        <div className="flex flex-col gap-2 px-3 py-2.5">
          <div className="flex min-h-9 items-center gap-3">{body}</div>
          {children}
        </div>
      )}
    </li>
  );
}

export function DetailsSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] overflow-y-auto rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader>
          <SheetTitle className="pr-8">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

// A label/value line inside a details sheet.
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}
