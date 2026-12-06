export const dashboardNavigation = [
  {
    href: "/dashboard",
    label: "Overview",
  },
  {
    href: "/fleet",
    label: "Fleet",
  },
  {
    href: "/fleet/history",
    label: "Fleet history",
  },
  {
    href: "/fleet/history/query",
    label: "History range query",
  },
] as const;

export interface DashboardBreadcrumb {
  label: string;
  href?: string;
}

export function isDashboardRouteActive(pathname: string, href: string): boolean {
  if (pathname === href) {
    return true;
  }

  if (href === "/dashboard") {
    return false;
  }

  if (href === "/fleet" && pathname.startsWith("/fleet/history")) {
    return false;
  }

  if (
    href === "/fleet/history" &&
    pathname.startsWith("/fleet/history/query")
  ) {
    return false;
  }

  return pathname.startsWith(`${href}/`);
}

export function getDashboardPageTitle(pathname: string): string {
  if (pathname === "/dashboard") {
    return "Overview";
  }

  if (pathname.startsWith("/fleet/history/query")) {
    return "History range query";
  }

  if (pathname.startsWith("/fleet/history")) {
    return "Fleet history";
  }

  if (pathname.startsWith("/fleet/")) {
    return "Truck detail";
  }

  if (pathname.startsWith("/fleet")) {
    return "Fleet";
  }

  return "Dashboard";
}

export function getDashboardBreadcrumbs(
  pathname: string,
): DashboardBreadcrumb[] {
  if (pathname === "/dashboard") {
    return [{ label: "Overview" }];
  }

  if (pathname.startsWith("/fleet/history/query")) {
    return [
      { label: "Fleet history", href: "/fleet/history" },
      { label: "Range query" },
    ];
  }

  if (pathname.startsWith("/fleet/history")) {
    return [{ label: "Fleet history" }];
  }

  if (pathname.startsWith("/fleet/")) {
    return [
      { label: "Fleet", href: "/fleet" },
      { label: "Truck detail" },
    ];
  }

  if (pathname.startsWith("/fleet")) {
    return [{ label: "Fleet" }];
  }

  return [{ label: "Dashboard" }];
}

export function getEmailInitials(email: string): string {
  const localPart = email.split("@")[0]?.trim() ?? "";

  if (!localPart) {
    return "?";
  }

  const parts = localPart.split(/[._-]+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }

  return localPart.slice(0, 2).toUpperCase();
}
