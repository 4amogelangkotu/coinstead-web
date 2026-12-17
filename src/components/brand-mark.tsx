import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The Coinstead mark: a solid coin stamped with a C, sprouting a leaf (your
 * household's money, growing). Drawn in currentColor on a 24×24 grid so the
 * tile's text colour sets it in both themes. The C is cut out of the coin with
 * a mask, so it shows the tile behind it. The same drawing is the favicon
 * (src/app/icon.svg, and the PNGs made from it); keep them in step.
 */
export function CoinsteadGlyph({ className }: { className?: string }) {
  // Each instance needs its own mask id; useId's characters aren't all valid in url(#…).
  const maskId = `coinstead-c-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <mask id={maskId}>
        <rect width="24" height="24" fill="#fff" />
        <path d="M14.4 12.6A3.4 3.4 0 1 0 14.4 17.4" stroke="#000" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </mask>
      <circle cx="12" cy="15" r="7" fill="currentColor" mask={`url(#${maskId})`} />
      <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 8V6.3" />
        <path d="M12 6.3C12 3.9 13.9 2.4 17.2 2.4c0 3-1.9 4.3-5.2 3.9z" />
      </g>
    </svg>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground",
        className
      )}
    >
      <CoinsteadGlyph className="size-6" />
    </span>
  );
}
