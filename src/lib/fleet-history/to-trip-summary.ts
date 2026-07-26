import { normalizeLocation } from "@/lib/fleetx/normalize/location";
import type { LatestTripSummaryViewModel } from "@/lib/fleetx/view-models";

import type { FleetHistorySnapshot } from "./types";

function sortSnapshotsByCapturedAt(
  snapshots: FleetHistorySnapshot[],
): FleetHistorySnapshot[] {
  return [...snapshots].sort(
    (left, right) =>
      Date.parse(left.capturedAt) - Date.parse(right.capturedAt),
  );
}

/** Builds a minimal synthetic latest-trip summary for map start/end markers. */
export function fleetHistorySnapshotsToTripSummary(
  snapshots: FleetHistorySnapshot[],
): LatestTripSummaryViewModel | undefined {
  if (snapshots.length === 0) {
    return undefined;
  }

  const sorted = sortSnapshotsByCapturedAt(snapshots);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  return {
    tripId: `history-${first.vehicleId}-${first.capturedAt}`,
    vehicleId: first.vehicleId,
    vehicleNumber: first.vehicleNumber,
    vehicleName: first.vehicleNumber,
    vehicleMake: "",
    vehicleModel: "",
    vehicleYear: 0,
    fuelType: "",
    driverName: last.driverName,
    sDate: first.capturedAt,
    eDate: last.capturedAt,
    startLocation: normalizeLocation(
      first.latitude,
      first.longitude,
      first.address,
    ),
    endLocation: normalizeLocation(
      last.latitude,
      last.longitude,
      last.address,
    ),
    sOdo: 0,
    eOdo: 0,
    sFuel: 0,
    eFuel: 0,
    tOdo: 0,
    tFuel: 0,
    mileage: 0,
    duration: 0,
    alarm: 0,
    dtc: 0,
    score: 0,
  };
}

/** Returns the newest driver and last-updated metadata for the upload header. */
export function getFleetHistoryUploadMetadata(
  snapshots: FleetHistorySnapshot[],
): {
  vehicleNumber: string;
  vehicleId: number;
  driverName: string;
  lastUpdatedAt: string | null;
  snapshotCount: number;
} {
  const sorted = sortSnapshotsByCapturedAt(snapshots);
  const latest = sorted[sorted.length - 1];

  return {
    vehicleNumber: latest.vehicleNumber,
    vehicleId: latest.vehicleId,
    driverName: latest.driverName,
    lastUpdatedAt: latest.lastUpdatedAt,
    snapshotCount: snapshots.length,
  };
}
