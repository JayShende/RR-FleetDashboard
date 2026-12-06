"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePageHeader } from "@/components/layout/page-header-context";
import { UserMenu } from "@/components/layout/user-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import {
  getDashboardBreadcrumbs,
  getDashboardPageTitle,
} from "@/lib/layout/navigation";
import { cn } from "@/lib/utils";

export function AppHeader({ email }: { email: string }) {
  const pathname = usePathname();
  const { state } = useSidebar();
  const { title, breadcrumbs } = usePageHeader();

  const pageTitle = title ?? getDashboardPageTitle(pathname);
  const pageBreadcrumbs = breadcrumbs ?? getDashboardBreadcrumbs(pathname);
  const isNestedRoute = pageBreadcrumbs.length > 1;

  return (
    <header className="sticky top-0 z-20 flex h-[3.25rem] shrink-0 items-center gap-3 border-b border-border/60 bg-background/75 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <SidebarTrigger className="-ml-1" />
      <Separator
        orientation="vertical"
        className={cn("hidden h-4 sm:block", state === "collapsed" && "sm:hidden")}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">
        {isNestedRoute ? (
          <>
            <h1 className="sr-only">{pageTitle}</h1>
            <Breadcrumb>
              <BreadcrumbList>
                {pageBreadcrumbs.map((crumb, index) => {
                  const isLast = index === pageBreadcrumbs.length - 1;

                  return (
                    <span key={`${crumb.label}-${index}`} className="contents">
                      <BreadcrumbItem>
                        {isLast || !crumb.href ? (
                          <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink render={<Link href={crumb.href} />}>
                            {crumb.label}
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                      {!isLast ? <BreadcrumbSeparator /> : null}
                    </span>
                  );
                })}
              </BreadcrumbList>
            </Breadcrumb>
          </>
        ) : (
          <h1 className="truncate text-sm font-medium tracking-tight text-foreground/90">
            {pageTitle}
          </h1>
        )}
      </div>

      <UserMenu email={email} variant="header" />
    </header>
  );
}
