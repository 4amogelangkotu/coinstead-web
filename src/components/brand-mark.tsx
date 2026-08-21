import { Sprout } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground",
        className
      )}
    >
      <Sprout className="size-6" />
    </span>
  );
}
