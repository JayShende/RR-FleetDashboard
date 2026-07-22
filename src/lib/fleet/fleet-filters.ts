import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";
import type { VehicleStatusCategory } from "@/lib/fleetx/normalize/status";

import {
  classifyTelemetryFreshness,
  type TelemetryFreshness,
} from "./telemetry-freshness";

export type FleetStatusFilter = VehicleStatusCategory | "ALL";
export type FleetFreshnessFilter = TelemetryFreshness | "ALL";

export interface FleetTableFilters {
  search: string;
  status: FleetStatusFilter;
  freshness: FleetFreshnessFilter;
}

export const DEFAULT_FLEET_TABLE_FILTERS: FleetTableFilters = {
  search: "",
  status: "ALL",
  freshness: "ALL",
};

/** True when a vehicle matches the free-text fleet explorer search. */
export function matchesFleetSearch(
  vehicle: FleetVehicleViewModel,
  query: string,
): boolean {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return true;
  }

  const searchableValues = [
    vehicle.vehicleNumber,
    vehicle.vehicleName,
    vehicle.driverName,
    vehicle.location.address,
    vehicle.location.label,
  ]
    .filter((value): value is string => Boolean(value?.trim()))
    .map((value) => value.toLowerCase());

  return searchableValues.some((value) => value.includes(normalizedQuery));
}

/** Applies fleet explorer search, status, and freshness filters client-side. */
export function filterFleetVehicles(
  vehicles: FleetVehicleViewModel[],
  filters: FleetTableFilters,
  nowMs: number = Date.now(),
): FleetVehicleViewModel[] {
  return vehicles.filter((vehicle) => {
    if (!matchesFleetSearch(vehicle, filters.search)) {
      return false;
    }

    if (
      filters.status !== "ALL" &&
      vehicle.currentStatusCategory !== filters.status
    ) {
      return false;
    }

    if (filters.freshness !== "ALL") {
      const freshness = classifyTelemetryFreshness(
        vehicle.lastUpdatedAt,
        nowMs,
      );

      if (freshness !== filters.freshness) {
        return false;
      }
    }

    return true;
  });
}
