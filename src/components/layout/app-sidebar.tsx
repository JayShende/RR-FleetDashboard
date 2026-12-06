"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarRange, History, LayoutDashboard, Truck } from "lucide-react";

import { UserMenu } from "@/components/layout/user-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  dashboardNavigation,
  isDashboardRouteActive,
} from "@/lib/layout/navigation";
import { cn } from "@/lib/utils";

const navigationIcons = {
  "/dashboard": LayoutDashboard,
  "/fleet": Truck,
  "/fleet/history": History,
  "/fleet/history/query": CalendarRange,
} as const;

function SidebarBrand() {
  const { state, isMobile } = useSidebar();
  const isCollapsed = !isMobile && state === "collapsed";

  return (
    <SidebarMenuButton
      size="lg"
      className={cn(
        "gap-0 hover:bg-transparent active:bg-transparent",
        isCollapsed
          ? "!h-auto !w-full !p-0 justify-center group-data-[collapsible=icon]:!size-auto overflow-visible"
          : "!h-auto min-h-0 w-full px-0 py-1",
      )}
      render={
        <Link
          href="/dashboard"
          aria-label="Rahul Roadways home"
          className={cn(
            "flex items-center",
            isCollapsed ? "h-8 w-full justify-center" : "w-full min-w-0",
          )}
        />
      }
    >
      {isCollapsed ? (
        <Image
          src="/images/logo-small.png"
          alt="Rahul Roadways"
          width={32}
          height={35}
          priority
          className="h-8 w-auto max-w-full shrink-0 object-contain"
        />
      ) : (
        <Image
          src="/images/header_logo.png"
          alt="Rahul Roadways"
          width={192}
          height={29}
          priority
          className="h-auto w-full min-w-0 object-contain object-left"
        />
      )}
    </SidebarMenuButton>
  );
}

export function AppSidebar({ email }: { email: string }) {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarHeader className="px-4 py-3 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarBrand />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarSeparator className="mx-3 opacity-60 group-data-[collapsible=icon]:hidden" />

      <SidebarContent className="px-1">
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 text-[0.6875rem] font-normal tracking-widest text-muted-foreground uppercase">
            Operations
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {dashboardNavigation.map((item) => {
                const Icon = navigationIcons[item.href];
                const active = isDashboardRouteActive(pathname, item.href);

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      render={
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                        />
                      }
                    >
                      <Icon aria-hidden="true" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/60 p-3">
        <UserMenu email={email} variant="sidebar" />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
