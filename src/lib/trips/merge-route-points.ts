import type {
  LatestTripViewModel,
  RoutePointViewModel,
} from "@/lib/fleetx/view-models";

import { getRoutePointKey } from "./route-point-key";

function isValidatedServerTime(
  serverTime: number | null,
): serverTime is number {
  return (
    serverTime !== null &&
    Number.isSafeInteger(serverTime) &&
    serverTime >= 0
  );
}

function getRoutePointSortMs(point: RoutePointViewModel): number {
  if (isValidatedServerTime(point.serverTime)) {
    return point.serverTime;
  }

  if (point.serverTimeIso) {
    const parsed = Date.parse(point.serverTimeIso);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  if (point.timeStamp) {
    const parsed = Date.parse(point.timeStamp);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return Number.MAX_SAFE_INTEGER;
}

/** Returns the greatest validated serverTime for the next incremental poll. */
export function getGreatestServerTime(
  routes: RoutePointViewModel[],
): number | undefined {
  let greatest: number | undefined;

  for (const point of routes) {
    if (!isValidatedServerTime(point.serverTime)) {
      continue;
    }

    greatest =
      greatest === undefined
        ? point.serverTime
        : Math.max(greatest, point.serverTime);
  }

  return greatest;
}

/** Sorts route points by validated server time, then by stable compound key. */
export function sortRoutePoints(
  routes: RoutePointViewModel[],
): RoutePointViewModel[] {
  return [...routes].sort((left, right) => {
    const timeDifference = getRoutePointSortMs(left) - getRoutePointSortMs(right);

    if (timeDifference !== 0) {
      return timeDifference;
    }

    return getRoutePointKey(left).localeCompare(getRoutePointKey(right));
  });
}

/** Removes duplicate route points, keeping the last occurrence for each key. */
export function dedupeRoutePoints(
  routes: RoutePointViewModel[],
): RoutePointViewModel[] {
  const byKey = new Map<string, RoutePointViewModel>();

  for (const point of routes) {
    byKey.set(getRoutePointKey(point), point);
  }

  return [...byKey.values()];
}

/** Merges incremental route points into an existing travelled path. */
export function mergeRoutePoints(
  existing: RoutePointViewModel[],
  incoming: RoutePointViewModel[],
): RoutePointViewModel[] {
  const byKey = new Map<string, RoutePointViewModel>();

  for (const point of existing) {
    byKey.set(getRoutePointKey(point), point);
  }

  for (const point of incoming) {
    byKey.set(getRoutePointKey(point), point);
  }

  return sortRoutePoints([...byKey.values()]);
}

/**
 * Applies one latest-trip response to accumulated route state.
 * Resets the travelled path when tripId changes so two trips never share one polyline.
 */
export function applyLatestTripRouteUpdate(
  existingRoutes: RoutePointViewModel[],
  existingTripId: string | undefined,
  response: Pick<LatestTripViewModel, "trip" | "routes">,
): RoutePointViewModel[] {
  const incomingTripId = response.trip.tripId;

  if (existingTripId === undefined || existingTripId !== incomingTripId) {
    return sortRoutePoints(dedupeRoutePoints(response.routes));
  }

  return mergeRoutePoints(existingRoutes, response.routes);
}
