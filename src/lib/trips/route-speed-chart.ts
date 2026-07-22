import { isAvailableMetric } from "@/lib/display/metrics";
import type { RoutePointViewModel } from "@/lib/fleetx/view-models";

import { getRoutePointReportedTime } from "./route-timeline-display";

export interface RouteSpeedChartPoint {
  reportedAtMs: number;
  speed: number;
}

const chartAxisTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
});

/** Formats route-point timestamps for compact chart axis labels. */
export function formatRouteSpeedChartAxisTime(reportedAtMs: number): string {
  return chartAxisTimeFormatter.format(new Date(reportedAtMs));
}

/** Builds ordered speed-over-time chart data from latest-trip route points. */
export function buildRouteSpeedChartData(
  routes: RoutePointViewModel[],
): RouteSpeedChartPoint[] {
  const points: RouteSpeedChartPoint[] = [];

  for (const route of routes) {
    const reportedTime = getRoutePointReportedTime(route);

    if (!reportedTime) {
      continue;
    }

    const reportedAtMs = Date.parse(reportedTime);

    if (!Number.isFinite(reportedAtMs) || !isAvailableMetric(route.speed)) {
      continue;
    }

    points.push({
      reportedAtMs,
      speed: route.speed,
    });
  }

  return points.sort((left, right) => left.reportedAtMs - right.reportedAtMs);
}
