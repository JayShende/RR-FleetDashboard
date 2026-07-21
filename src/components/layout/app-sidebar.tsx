"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Truck } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  dashboardNavigation,
  isDashboardRouteActive,
} from "@/lib/layout/navigation";

import { UserMenu } from "./user-menu";

const navigationIcons = {
  "/dashboard": LayoutDashboard,
  "/fleet": Truck,
} as const;

interface SidebarContentProps {
  email: string;
  onNavigate?: () => void;
}

export function SidebarContent({
  email,
  onNavigate,
}: SidebarContentProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-4">
        <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground">
          RR
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight">Rahul Roadways</p>
          <p className="text-xs text-muted-foreground">Fleet operations</p>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 p-3">
        <p className="px-3 pb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Operations
        </p>
        <ul className="space-y-1">
          {dashboardNavigation.map((item) => {
            const Icon = navigationIcons[item.href];
            const active = isDashboardRouteActive(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        <UserMenu email={email} />
      </div>
    </div>
  );
}

export function AppSidebar({ email }: { email: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:block">
      <SidebarContent email={email} />
    </aside>
  );
}
