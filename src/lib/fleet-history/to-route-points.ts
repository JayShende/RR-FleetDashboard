import { normalizeLocation } from "@/lib/fleetx/normalize/location";
import type { RoutePointViewModel } from "@/lib/fleetx/view-models";
import { sortRoutePoints } from "@/lib/trips/merge-route-points";

import type { FleetHistorySnapshot } from "./types";

/** Adapts captured snapshots into route points for timeline and map replay. */
export function fleetHistorySnapshotsToRoutePoints(
  snapshots: FleetHistorySnapshot[],
): RoutePointViewModel[] {
  const routePoints = snapshots.map((snapshot) => {
    const capturedAtMs = Date.parse(snapshot.capturedAt);

    return {
      type: "GPS",
      location: normalizeLocation(
        snapshot.latitude,
        snapshot.longitude,
        snapshot.address,
      ),
      speed: snapshot.speed,
      timeStamp: null,
      serverTime: Number.isFinite(capturedAtMs) ? capturedAtMs : null,
      serverTimeIso: snapshot.capturedAt,
      rawStatus: snapshot.rawStatus,
      statusCategory: snapshot.statusCategory,
    };
  });

  return sortRoutePoints(routePoints);
}
