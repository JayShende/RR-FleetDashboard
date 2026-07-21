import type { RoutePointViewModel } from "@/lib/fleetx/view-models";

/** Returns the best available reported timestamp for a route point. */
export function getRoutePointReportedTime(
  point: RoutePointViewModel,
): string | null {
  return point.timeStamp ?? point.serverTimeIso ?? null;
}
