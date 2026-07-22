import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

import {
  DEFAULT_FLEET_TABLE_FILTERS,
  filterFleetVehicles,
  matchesFleetSearch,
} from "./fleet-filters";
import {
  classifyTelemetryFreshness,
  TELEMETRY_STALE_THRESHOLD_MS,
} from "./telemetry-freshness";

function createVehicle(
  overrides: Partial<FleetVehicleViewModel> = {},
): FleetVehicleViewModel {
  return {
    vehicleId: 101,
    vehicleNumber: "MH12AB1234",
    vehicleName: "Truck Alpha",
    vehicleMake: "Tata",
    vehicleModel: "LPT",
    vehicleYear: 2022,
    vehicleType: "Truck",
    fuelType: "Diesel",
    driverName: "Ravi Kumar",
    speed: 42,
    rawStatus: "RUNNING",
    statusCategory: "RUNNING",
    rawCurrentStatus: "RUNNING",
    currentStatusCategory: "RUNNING",
    location: {
      latitude: 18.5204,
      longitude: 73.8567,
      address: "Pune, Maharashtra",
      label: "Pune, Maharashtra",
    },
    totalFuelConsumption: 1200,
    totalOdometer: 45000,
    mileage: 4.2,
    currentKm: null,
    lastUpdatedAt: "2026-07-21T10:00:00.000Z",
    lastStatusTime: null,
    lastAccOn: null,
    durationEngineOn: 0,
    deviceAttributes: {},
    ...overrides,
  };
}

describe("telemetry freshness", () => {
  it("classifies recent updates as fresh", () => {
    const nowMs = Date.parse("2026-07-21T10:05:00.000Z");

    assert.equal(
      classifyTelemetryFreshness("2026-07-21T10:00:00.000Z", nowMs),
      "FRESH",
    );
  });

  it("classifies older updates as stale", () => {
    const nowMs =
      Date.parse("2026-07-21T10:00:00.000Z") +
      TELEMETRY_STALE_THRESHOLD_MS +
      1;

    assert.equal(
      classifyTelemetryFreshness("2026-07-21T10:00:00.000Z", nowMs),
      "STALE",
    );
  });

  it("treats missing or invalid timestamps as unavailable", () => {
    assert.equal(classifyTelemetryFreshness(null), "UNAVAILABLE");
    assert.equal(classifyTelemetryFreshness(undefined), "UNAVAILABLE");
    assert.equal(classifyTelemetryFreshness("not-a-date"), "UNAVAILABLE");
  });
});

describe("fleet explorer filters", () => {
  it("matches registration, vehicle name, driver, and address search terms", () => {
    const vehicle = createVehicle();

    assert.equal(matchesFleetSearch(vehicle, "mh12ab"), true);
    assert.equal(matchesFleetSearch(vehicle, "alpha"), true);
    assert.equal(matchesFleetSearch(vehicle, "ravi"), true);
    assert.equal(matchesFleetSearch(vehicle, "pune"), true);
    assert.equal(matchesFleetSearch(vehicle, "chennai"), false);
  });

  it("combines search, status, and freshness filters", () => {
    const nowMs = Date.parse("2026-07-21T10:05:00.000Z");
    const vehicles = [
      createVehicle({
        vehicleId: 1,
        vehicleNumber: "MH12AB1234",
        currentStatusCategory: "RUNNING",
        lastUpdatedAt: "2026-07-21T10:00:00.000Z",
      }),
      createVehicle({
        vehicleId: 2,
        vehicleNumber: "MH12CD5678",
        vehicleName: "Beta Truck",
        currentStatusCategory: "PARKED",
        lastUpdatedAt: "2026-07-21T08:00:00.000Z",
      }),
      createVehicle({
        vehicleId: 3,
        vehicleNumber: "MH12EF9012",
        vehicleName: "Gamma Truck",
        currentStatusCategory: "RUNNING",
        lastUpdatedAt: null,
      }),
    ];

    assert.deepEqual(
      filterFleetVehicles(vehicles, {
        ...DEFAULT_FLEET_TABLE_FILTERS,
        search: "beta",
      }, nowMs).map((vehicle) => vehicle.vehicleId),
      [2],
    );

    assert.deepEqual(
      filterFleetVehicles(vehicles, {
        ...DEFAULT_FLEET_TABLE_FILTERS,
        status: "RUNNING",
      }, nowMs).map((vehicle) => vehicle.vehicleId),
      [1, 3],
    );

    assert.deepEqual(
      filterFleetVehicles(vehicles, {
        ...DEFAULT_FLEET_TABLE_FILTERS,
        freshness: "STALE",
      }, nowMs).map((vehicle) => vehicle.vehicleId),
      [2],
    );
  });
});
