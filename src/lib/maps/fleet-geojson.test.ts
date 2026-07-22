import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

import {
  isMappableVehicle,
  toFleetGeoJson,
} from "./fleet-geojson";

function createVehicle(
  overrides: Partial<FleetVehicleViewModel> = {},
): FleetVehicleViewModel {
  return {
    vehicleId: 2141764,
    vehicleNumber: "MH12AB1234",
    vehicleName: "Truck 1",
    vehicleMake: "Tata",
    vehicleModel: "LPT",
    vehicleYear: 2022,
    vehicleType: "TRUCK",
    fuelType: "Diesel",
    driverName: "Ramesh Kumar",
    speed: 42,
    rawStatus: "Running",
    statusCategory: "RUNNING",
    rawCurrentStatus: "Running",
    currentStatusCategory: "RUNNING",
    location: {
      latitude: 18.5204,
      longitude: 73.8567,
      address: "Pune, Maharashtra",
      label: "Pune, Maharashtra",
    },
    totalFuelConsumption: 100,
    totalOdometer: 50000,
    mileage: 4.2,
    currentKm: null,
    lastUpdatedAt: "2026-07-21T10:15:00.000Z",
    lastStatusTime: "2026-07-21T10:14:00.000Z",
    lastAccOn: null,
    durationEngineOn: 3600,
    deviceAttributes: {},
    ...overrides,
  };
}

describe("fleet geojson conversion", () => {
  it("maps valid vehicles to GeoJSON point features", () => {
    const geoJson = toFleetGeoJson([createVehicle()]);

    assert.equal(geoJson.type, "FeatureCollection");
    assert.equal(geoJson.features.length, 1);
    assert.deepEqual(geoJson.features[0]?.geometry.coordinates, [
      73.8567, 18.5204,
    ]);
    assert.equal(geoJson.features[0]?.properties.vehicleNumber, "MH12AB1234");
    assert.equal(geoJson.features[0]?.properties.locationLabel, "Pune, Maharashtra");
  });

  it("uses currentStatus for marker status when status differs", () => {
    const geoJson = toFleetGeoJson([
      createVehicle({
        rawStatus: "Ignition Off",
        statusCategory: "UNKNOWN",
        rawCurrentStatus: "PARKED",
        currentStatusCategory: "PARKED",
      }),
    ]);

    assert.equal(geoJson.features[0]?.properties.rawStatus, "PARKED");
    assert.equal(geoJson.features[0]?.properties.statusCategory, "PARKED");
  });

  it("skips invalid coordinates without failing the collection", () => {
    const geoJson = toFleetGeoJson([
      createVehicle({
        vehicleId: 1,
        vehicleNumber: "INVALID",
        location: {
          latitude: 0,
          longitude: 0,
          address: null,
          label: "Location unavailable",
        },
      }),
      createVehicle({
        vehicleId: 2,
        vehicleNumber: "VALID",
      }),
    ]);

    assert.equal(geoJson.features.length, 1);
    assert.equal(geoJson.features[0]?.properties.vehicleNumber, "VALID");
  });

  it("uses coordinate labels when address metadata is missing", () => {
    const geoJson = toFleetGeoJson([
      createVehicle({
        location: {
          latitude: 19.076,
          longitude: 72.8777,
          address: null,
          label: "19.076, 72.8777",
        },
      }),
    ]);

    assert.equal(geoJson.features[0]?.properties.locationLabel, "19.076, 72.8777");
  });

  it("identifies mappable vehicles from normalized coordinates", () => {
    assert.equal(isMappableVehicle(createVehicle()), true);
    assert.equal(
      isMappableVehicle(
        createVehicle({
          location: {
            latitude: null,
            longitude: null,
            address: null,
            label: "Location unavailable",
          },
        }),
      ),
      false,
    );
  });
});
