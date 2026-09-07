import { isAvailableMetric } from "@/lib/display/metrics";

import type { FleetHistorySnapshot } from "./types";

export interface NearestOdometerSnapshot {
  snapshot: FleetHistorySnapshot;
  capturedAtMs: number;
  deltaMs: number;
  totalOdometer: number | null;
}

export interface HistoryOdometerTravelResult {
  start: NearestOdometerSnapshot;
  end: NearestOdometerSnapshot;
  kilometers: number | null;
}

function snapshotCapturedAtMs(snapshot: FleetHistorySnapshot): number | null {
  const timestamp = Date.parse(snapshot.capturedAt);

  if (!Number.isFinite(timestamp)) {
    return null;
  }

  return timestamp;
}

export function getSnapshotOdometer(
  snapshot: FleetHistorySnapshot,
): number | null {
  return isAvailableMetric(snapshot.totalOdometer) ? snapshot.totalOdometer : null;
}

/** Returns the snapshot whose `capturedAt` is closest to the selected instant. */
export function findNearestSnapshot(
  snapshots: FleetHistorySnapshot[],
  timestampMs: number,
): NearestOdometerSnapshot | null {
  if (!Number.isFinite(timestampMs) || snapshots.length === 0) {
    return null;
  }

  let nearest: NearestOdometerSnapshot | null = null;

  for (const snapshot of snapshots) {
    const capturedAtMs = snapshotCapturedAtMs(snapshot);

    if (capturedAtMs === null) {
      continue;
    }

    const candidate: NearestOdometerSnapshot = {
      snapshot,
      capturedAtMs,
      deltaMs: Math.abs(capturedAtMs - timestampMs),
      totalOdometer: getSnapshotOdometer(snapshot),
    };

    if (!nearest || candidate.deltaMs < nearest.deltaMs) {
      nearest = candidate;
      continue;
    }

    if (
      candidate.deltaMs === nearest.deltaMs &&
      candidate.capturedAtMs < nearest.capturedAtMs
    ) {
      nearest = candidate;
    }
  }

  return nearest;
}

export function getOdometerTravelBetweenTimestamps(
  snapshots: FleetHistorySnapshot[],
  startTimestampMs: number,
  endTimestampMs: number,
): HistoryOdometerTravelResult | null {
  if (!Number.isFinite(startTimestampMs) || !Number.isFinite(endTimestampMs)) {
    return null;
  }

  if (endTimestampMs < startTimestampMs) {
    return null;
  }

  const start = findNearestSnapshot(snapshots, startTimestampMs);
  const end = findNearestSnapshot(snapshots, endTimestampMs);

  if (!start || !end) {
    return null;
  }

  const kilometers =
    start.totalOdometer !== null &&
    end.totalOdometer !== null &&
    end.totalOdometer >= start.totalOdometer
      ? end.totalOdometer - start.totalOdometer
      : null;

  return { start, end, kilometers };
}
