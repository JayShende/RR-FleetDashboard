"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { PageHeaderProvider } from "@/components/layout/page-header-context";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

interface DashboardShellProps {
  email: string;
  children: ReactNode;
}

export function DashboardShell({ email, children }: DashboardShellProps) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return (
      <div className="min-h-svh min-w-0 bg-muted/25">
        <div className="mx-auto flex w-full max-w-[100rem] min-w-0 flex-1 flex-col p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <PageHeaderProvider>
        <AppSidebar email={email} />
        <SidebarInset className="min-w-0 bg-muted/25">
          <a
            href="#dashboard-content"
            className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-md bg-background px-4 py-3 font-medium shadow-md focus:translate-y-0"
          >
            Skip to dashboard content
          </a>
          <AppHeader email={email} />
          <div
            id="dashboard-content"
            tabIndex={-1}
            className="mx-auto flex w-full max-w-[100rem] min-w-0 flex-1 flex-col p-4 sm:p-6 lg:p-8"
          >
            {children}
          </div>
        </SidebarInset>
      </PageHeaderProvider>
    </SidebarProvider>
  );
}
