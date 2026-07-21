import "server-only";

import { getLatestTrip } from "./client";
import { FleetxInvalidRequestError } from "./errors";
import {
  toLatestTripViewModel,
  type LatestTripViewModel,
} from "./view-models";
import type { FleetxLatestTripResponse } from "./types";

export interface LatestTripRequest {
  vehicleId: number;
  timeAfter?: number;
}

export interface LatestTripServiceDependencies {
  fetchLatestTrip: (
    vehicleId: number,
    timeAfter?: number,
  ) => Promise<FleetxLatestTripResponse>;
}

function assertLatestTripRequest(request: LatestTripRequest): void {
  if (
    !Number.isSafeInteger(request.vehicleId) ||
    request.vehicleId <= 0
  ) {
    throw new FleetxInvalidRequestError();
  }

  if (
    request.timeAfter !== undefined &&
    (!Number.isSafeInteger(request.timeAfter) || request.timeAfter < 0)
  ) {
    throw new FleetxInvalidRequestError();
  }
}

/**
 * Orchestrates full and incremental latest-trip fetches without caching.
 *
 * Initial polls call Fleetx with `vehicleId` only. Incremental polls add the
 * last processed `serverTime` as `timeAfter`. Each request is forwarded live so
 * trip summaries, route points, and current telemetry stay fresh.
 */
export class LatestTripService {
  constructor(
    private readonly dependencies: LatestTripServiceDependencies,
  ) {}

  fetchLatestTripView(request: LatestTripRequest): Promise<LatestTripViewModel> {
    assertLatestTripRequest(request);

    const { vehicleId, timeAfter } = request;

    if (timeAfter === undefined) {
      return this.dependencies
        .fetchLatestTrip(vehicleId)
        .then(toLatestTripViewModel);
    }

    return this.dependencies
      .fetchLatestTrip(vehicleId, timeAfter)
      .then(toLatestTripViewModel);
  }
}

const latestTripService = new LatestTripService({
  fetchLatestTrip: getLatestTrip,
});

export function fetchLatestTripView(
  vehicleId: number,
  timeAfter?: number,
): Promise<LatestTripViewModel> {
  return latestTripService.fetchLatestTripView({ vehicleId, timeAfter });
}

export function createLatestTripService(
  dependencies: Partial<LatestTripServiceDependencies> = {},
): LatestTripService {
  return new LatestTripService({
    fetchLatestTrip: dependencies.fetchLatestTrip ?? getLatestTrip,
  });
}
