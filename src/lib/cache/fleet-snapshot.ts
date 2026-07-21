import "server-only";

import { getRealtimeFleet } from "@/lib/fleetx/client";
import {
  toFleetSnapshotViewModel,
  type FleetSnapshotViewModel,
} from "@/lib/fleetx/view-models";
import type { FleetxLiveFleetResponse } from "@/lib/fleetx/types";

const DEFAULT_FLEET_SNAPSHOT_TTL_MS = 2_000;

export interface FleetSnapshotDependencies {
  fetchFleet: () => Promise<FleetxLiveFleetResponse>;
  ttlMs: number;
  now: () => number;
}

type FleetSnapshotEntry = {
  data: FleetSnapshotViewModel;
  fetchedAt: number;
};

/**
 * Short-lived in-process fleet snapshot cache with single-flight deduplication.
 *
 * Concurrent dashboard requests share one Fleetx fleet call while the snapshot
 * remains fresh within the configured TTL window.
 */
export class FleetSnapshotCache {
  private entry: FleetSnapshotEntry | undefined;
  private inFlight: Promise<FleetSnapshotViewModel> | undefined;

  constructor(private readonly dependencies: FleetSnapshotDependencies) {}

  getSnapshot(): Promise<FleetSnapshotViewModel> {
    const now = this.dependencies.now();
    const cached = this.entry;

    if (cached && now - cached.fetchedAt < this.dependencies.ttlMs) {
      return Promise.resolve(cached.data);
    }

    if (this.inFlight) {
      return this.inFlight;
    }

    const request = this.dependencies
      .fetchFleet()
      .then((fleet) => toFleetSnapshotViewModel(fleet))
      .then((data) => {
        this.entry = {
          data,
          fetchedAt: this.dependencies.now(),
        };
        return data;
      })
      .finally(() => {
        if (this.inFlight === request) {
          this.inFlight = undefined;
        }
      });

    this.inFlight = request;
    return request;
  }
}

const fleetSnapshotCache = new FleetSnapshotCache({
  fetchFleet: getRealtimeFleet,
  ttlMs: DEFAULT_FLEET_SNAPSHOT_TTL_MS,
  now: () => Date.now(),
});

export function getFleetSnapshot(): Promise<FleetSnapshotViewModel> {
  return fleetSnapshotCache.getSnapshot();
}

export function createFleetSnapshotCache(
  dependencies: Partial<FleetSnapshotDependencies> = {},
): FleetSnapshotCache {
  return new FleetSnapshotCache({
    fetchFleet: dependencies.fetchFleet ?? getRealtimeFleet,
    ttlMs: dependencies.ttlMs ?? DEFAULT_FLEET_SNAPSHOT_TTL_MS,
    now: dependencies.now ?? (() => Date.now()),
  });
}
