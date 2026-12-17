"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, LayoutDashboard, Menu, PiggyBank, Plus, type LucideIcon } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { requestQuickAdd } from "@/lib/quick-add";
import { cn } from "@/lib/utils";

const itemClass =
  "flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset [&_svg]:size-5";

function Tab({ href, label, icon: Icon, active }: { href: string; label: string; icon: LucideIcon; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn(itemClass, active && "text-primary")}>
      <Icon aria-hidden />
      <span>{label}</span>
    </Link>
  );
}

// Navigation along the bottom of the screen on phones; from md up the sidebar does this job.
// "More" opens the sidebar, which on phones is a sheet with every page in it.
export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { openMobile, setOpenMobile } = useSidebar();

  const isActive = (href: string) => pathname.startsWith(href);
  const onOtherPage = !["/dashboard", "/transactions", "/budgets"].some(isActive);

  function addTransaction() {
    requestQuickAdd();
    if (!isActive("/transactions")) router.push("/transactions");
  }

  return (
    <nav
      aria-label="Quick navigation"
      data-mobile-tab-bar
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] backdrop-blur md:hidden"
    >
      <ul className="grid h-16 grid-cols-5">
        <li>
          <Tab href="/dashboard" label="Dashboard" icon={LayoutDashboard} active={isActive("/dashboard")} />
        </li>
        <li>
          <Tab href="/transactions" label="Transactions" icon={ArrowLeftRight} active={isActive("/transactions")} />
        </li>
        <li className="flex items-center justify-center">
          <button
            type="button"
            onClick={addTransaction}
            aria-label="New transaction"
            className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95"
          >
            <Plus className="size-6" aria-hidden />
          </button>
        </li>
        <li>
          <Tab href="/budgets" label="Budgets" icon={PiggyBank} active={isActive("/budgets")} />
        </li>
        <li>
          <button
            type="button"
            onClick={() => setOpenMobile(true)}
            aria-haspopup="dialog"
            aria-expanded={openMobile}
            className={cn(itemClass, onOtherPage && "text-primary")}
          >
            <Menu aria-hidden />
            <span>More</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
