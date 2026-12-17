"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { LoadingState } from "@/components/loading-state";
import { MobileTabBar } from "@/components/mobile-tab-bar";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/accounts": "Accounts",
  "/categories": "Categories",
  "/transactions": "Transactions",
  "/import": "Import statement",
  "/budgets": "Budgets",
  "/savings": "Savings goals",
  "/shopping": "Shopping lists",
  "/calculator": "Calculator",
  "/recurring": "Recurring transactions",
  "/reports": "Reports",
  "/profile": "Profile",
  "/settings": "Settings",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="h-14 shrink-0 border-b" />
        <div className="w-full flex-1 px-4 py-6 sm:px-6">
          <LoadingState />
        </div>
      </div>
    );
  }

  const title = Object.entries(PAGE_TITLES).find(([href]) => pathname.startsWith(href))?.[1] ?? "Coinstead";

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-background px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-3 focus:ring-ring/50"
      >
        Skip to content
      </a>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          {/* On phones the tab bar's More button opens the sidebar instead. */}
          <SidebarTrigger className="hidden md:inline-flex" />
          <Separator orientation="vertical" className="hidden h-4 md:block" />
          <span className="text-sm font-medium">{title}</span>
        </header>
        <main id="main-content" tabIndex={-1} className="w-full flex-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none sm:px-6 md:pb-6">
          {children}
        </main>
        <MobileTabBar />
      </SidebarInset>
    </SidebarProvider>
  );
}
