import "server-only";

import {
  fleetxLatestTripResponseSchema,
  fleetxLiveFleetResponseSchema,
  fleetxLiveVehicleResponseSchema,
} from "./schemas";
import {
  FleetxInvalidRequestError,
} from "./errors";
import { requestFleetx } from "./request";
import type {
  FleetxLatestTripResponse,
  FleetxLiveFleetResponse,
  FleetxLiveVehicleResponse,
} from "./types";

const LIVE_FLEET_PATH = "/api/v1/analytics/live";
const LIVE_VEHICLE_PATH = "/api/v1/analytics/live/byNumber";
const LATEST_TRIP_PATH = "/api/v1/trips/latest/";

export type FleetxRequester = typeof requestFleetx;

export interface FleetxClientDependencies {
  request: FleetxRequester;
}

export class FleetxClient {
  private readonly request: FleetxRequester;

  constructor(dependencies?: Partial<FleetxClientDependencies>) {
    this.request = dependencies?.request ?? requestFleetx;
  }

  getRealtimeFleet(): Promise<FleetxLiveFleetResponse> {
    return this.request({
      path: LIVE_FLEET_PATH,
      schema: fleetxLiveFleetResponseSchema,
    });
  }

  getRealtimeVehicle(
    vehicleNumber: string,
  ): Promise<FleetxLiveVehicleResponse> {
    const normalizedVehicleNumber = vehicleNumber.trim();

    if (normalizedVehicleNumber.length === 0) {
      throw new FleetxInvalidRequestError();
    }

    return this.request({
      path: `${LIVE_VEHICLE_PATH}/${encodeURIComponent(normalizedVehicleNumber)}`,
      schema: fleetxLiveVehicleResponseSchema,
      notFoundKind: "vehicle",
    });
  }

  getLatestTrip(
    vehicleId: number,
    timeAfter?: number,
  ): Promise<FleetxLatestTripResponse> {
    if (!Number.isSafeInteger(vehicleId) || vehicleId <= 0) {
      throw new FleetxInvalidRequestError();
    }

    if (
      timeAfter !== undefined &&
      (!Number.isSafeInteger(timeAfter) || timeAfter < 0)
    ) {
      throw new FleetxInvalidRequestError();
    }

    const query = new URLSearchParams({ vehicleId: String(vehicleId) });

    if (timeAfter !== undefined) {
      query.set("timeAfter", String(timeAfter));
    }

    return this.request({
      path: `${LATEST_TRIP_PATH}?${query}`,
      schema: fleetxLatestTripResponseSchema,
      notFoundKind: "latest-trip",
    });
  }
}

const fleetxClient = new FleetxClient();

export function getRealtimeFleet(): Promise<FleetxLiveFleetResponse> {
  return fleetxClient.getRealtimeFleet();
}

export function getRealtimeVehicle(
  vehicleNumber: string,
): Promise<FleetxLiveVehicleResponse> {
  return fleetxClient.getRealtimeVehicle(vehicleNumber);
}

export function getLatestTrip(
  vehicleId: number,
  timeAfter?: number,
): Promise<FleetxLatestTripResponse> {
  return fleetxClient.getLatestTrip(vehicleId, timeAfter);
}
