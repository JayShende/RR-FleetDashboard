import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";
import type { VehicleStatusCategory } from "@/lib/fleetx/normalize/status";
import { hasValidCoordinates } from "@/lib/fleetx/location";

export interface FleetVehicleFeatureProperties {
  vehicleId: number;
  vehicleNumber: string;
  driverName: string;
  speed: number;
  rawStatus: string;
  statusCategory: VehicleStatusCategory;
  locationLabel: string;
  lastUpdatedAt: string | null;
}

export interface FleetGeoJsonPoint {
  type: "Point";
  coordinates: [number, number];
}

export interface FleetGeoJsonFeature {
  type: "Feature";
  geometry: FleetGeoJsonPoint;
  properties: FleetVehicleFeatureProperties;
}

export interface FleetGeoJsonFeatureCollection {
  type: "FeatureCollection";
  features: FleetGeoJsonFeature[];
}

export const EMPTY_FLEET_GEOJSON: FleetGeoJsonFeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

/** True when a normalized vehicle has map-safe coordinates. */
export function isMappableVehicle(vehicle: FleetVehicleViewModel): boolean {
  if (
    vehicle.location.latitude === null ||
    vehicle.location.longitude === null
  ) {
    return false;
  }

  return hasValidCoordinates({
    latitude: vehicle.location.latitude,
    longitude: vehicle.location.longitude,
  });
}

/**
 * Converts normalized fleet vehicles to a GeoJSON source.
 * Marker status uses Fleetx `currentStatus` (operational category).
 * Invalid coordinates are skipped without failing the collection.
 */
export function toFleetGeoJson(
  vehicles: FleetVehicleViewModel[],
): FleetGeoJsonFeatureCollection {
  const features: FleetGeoJsonFeature[] = [];

  for (const vehicle of vehicles) {
    if (!isMappableVehicle(vehicle)) {
      continue;
    }

    features.push({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [
          vehicle.location.longitude as number,
          vehicle.location.latitude as number,
        ],
      },
      properties: {
        vehicleId: vehicle.vehicleId,
        vehicleNumber: vehicle.vehicleNumber,
        driverName: vehicle.driverName,
        speed: vehicle.speed,
        rawStatus: vehicle.rawCurrentStatus,
        statusCategory: vehicle.currentStatusCategory,
        locationLabel: vehicle.location.label,
        lastUpdatedAt: vehicle.lastUpdatedAt,
      },
    });
  }

  return {
    type: "FeatureCollection",
    features,
  };
}
