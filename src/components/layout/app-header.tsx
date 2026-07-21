"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getDashboardPageTitle } from "@/lib/layout/navigation";

import { SidebarContent } from "./app-sidebar";
import { UserMenu } from "./user-menu";

export function AppHeader({ email }: { email: string }) {
  const pathname = usePathname();
  const [navigationOpen, setNavigationOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-16 min-w-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <Sheet open={navigationOpen} onOpenChange={setNavigationOpen}>
        <SheetTrigger
          render={
            <Button
              variant="outline"
              size="icon-lg"
              className="size-11 lg:hidden"
              aria-label="Open navigation"
            />
          }
        >
          <Menu aria-hidden="true" />
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-[min(20rem,calc(100vw-2rem))] gap-0 bg-sidebar p-0 text-sidebar-foreground [&>[data-slot=sheet-close]]:size-11"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Rahul Roadways navigation</SheetTitle>
            <SheetDescription>
              Navigate the fleet operations dashboard.
            </SheetDescription>
          </SheetHeader>
          <SidebarContent
            email={email}
            onNavigate={() => setNavigationOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">
          Fleet Operations Dashboard
        </p>
        <h1 className="truncate text-lg font-semibold tracking-tight">
          {getDashboardPageTitle(pathname)}
        </h1>
      </div>

      <div className="hidden min-w-0 max-w-sm md:block">
        <UserMenu email={email} compact />
      </div>
    </header>
  );
}
