import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  FleetSnapshotViewModel,
  FleetVehicleViewModel,
} from "@/lib/fleetx/view-models";

import {
  buildVehicleRefreshApiPath,
  normalizeVehicleNumberForLookup,
  parseRouteVehicleId,
  resolveVehicleFromSnapshot,
} from "./selection";

function createVehicle(
  overrides: Partial<FleetVehicleViewModel> = {},
): FleetVehicleViewModel {
  return {
    vehicleId: 2141764,
    vehicleNumber: "MH48CB0069",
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
    totalOdometer: 54000,
    mileage: 4.2,
    currentKm: null,
    lastUpdatedAt: "2026-07-22T08:00:00.000Z",
    lastStatusTime: "2026-07-22T08:00:00.000Z",
    lastAccOn: "2026-07-22T07:30:00.000Z",
    durationEngineOn: 1800,
    deviceAttributes: {},
    ...overrides,
  };
}

function createSnapshot(
  vehicles: FleetVehicleViewModel[],
): FleetSnapshotViewModel {
  return {
    totalVehicles: vehicles.length,
    runningVehicles: 1,
    idleVehicles: 0,
    parkedVehicles: 0,
    removedVehicles: 0,
    inshopVehicles: 0,
    disconnectedVehicles: 0,
    unreachableVehicles: 0,
    immobilisedVehicles: 0,
    nopowerVehicles: 0,
    standbyVehicles: 0,
    batteryDischargedVehicles: 0,
    utilization: 0,
    alarms: 0,
    dtc: 0,
    fuelSensorDisconnected: 0,
    fuelSensorStuck: 0,
    fuelSensorWorking: 0,
    fuelSensorUncalibrated: 0,
    vehicles,
  };
}

describe("fleet vehicle selection", () => {
  it("accepts positive integer route vehicleIds and rejects invalid values", () => {
    assert.equal(parseRouteVehicleId("2141764"), 2141764);
    assert.equal(parseRouteVehicleId(" 2141764 "), 2141764);
    assert.equal(parseRouteVehicleId(""), null);
    assert.equal(parseRouteVehicleId("   "), null);
    assert.equal(parseRouteVehicleId(undefined), null);
    assert.equal(parseRouteVehicleId("0"), null);
    assert.equal(parseRouteVehicleId("-1"), null);
    assert.equal(parseRouteVehicleId("1.5"), null);
    assert.equal(parseRouteVehicleId("abc"), null);
  });

  it("trims registration numbers before focused lookup", () => {
    assert.equal(
      normalizeVehicleNumberForLookup("  MH48CB0069  "),
      "MH48CB0069",
    );
    assert.equal(normalizeVehicleNumberForLookup(""), null);
    assert.equal(normalizeVehicleNumberForLookup("   "), null);
  });

  it("URL-encodes registration values for the by-number endpoint", () => {
    assert.equal(
      buildVehicleRefreshApiPath("  MH 04/LE#8924  "),
      "/api/fleet/vehicles/MH%2004%2FLE%238924",
    );
    assert.equal(buildVehicleRefreshApiPath(""), null);
  });

  it("resolves vehicles from the fleet snapshot by numeric vehicleId", () => {
    const vehicle = createVehicle();
    const snapshot = createSnapshot([vehicle]);

    assert.deepEqual(resolveVehicleFromSnapshot(undefined, 2141764), {
      kind: "pending",
    });
    assert.deepEqual(resolveVehicleFromSnapshot(snapshot, 2141764), {
      kind: "found",
      vehicle,
    });
    assert.deepEqual(resolveVehicleFromSnapshot(snapshot, 999999), {
      kind: "not-in-snapshot",
    });
  });

  it("does not treat registration numbers as vehicleIds during snapshot lookup", () => {
    const vehicle = createVehicle({ vehicleId: 101, vehicleNumber: "MH12AB1234" });
    const snapshot = createSnapshot([vehicle]);

    assert.deepEqual(resolveVehicleFromSnapshot(snapshot, 101), {
      kind: "found",
      vehicle,
    });
    assert.deepEqual(resolveVehicleFromSnapshot(snapshot, 12), {
      kind: "not-in-snapshot",
    });
  });
});
