import type { RoutePointViewModel } from "@/lib/fleetx/view-models";

/** Stable compound key for deduplicating Fleetx route points across polls. */
export function getRoutePointKey(point: RoutePointViewModel): string {
  const serverTime = point.serverTime ?? "na";
  const latitude = point.location.latitude;
  const longitude = point.location.longitude;

  return `${serverTime}|${latitude}|${longitude}|${point.type}`;
}
