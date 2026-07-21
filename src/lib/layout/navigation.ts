export const dashboardNavigation = [
  {
    href: "/dashboard",
    label: "Overview",
  },
  {
    href: "/fleet",
    label: "Fleet",
  },
] as const;

export function isDashboardRouteActive(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
}

export function getDashboardPageTitle(pathname: string): string {
  return pathname === "/dashboard" ? "Overview" : pathname.startsWith("/fleet") ? "Fleet" : "Dashboard";
}
