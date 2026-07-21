import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  FleetxLatestTripResponse,
  FleetxLiveFleetResponse,
  FleetxLiveFleetVehicle,
} from "../types";
import {
  toFleetSnapshotViewModel,
  toFleetVehicleViewModel,
  toLatestTripViewModel,
} from "../view-models";
import { normalizeLocation } from "./location";
import { normalizeVehicleStatus } from "./status";
import { normalizeTimestamp } from "./timestamps";

function liveVehicle(
  overrides: Partial<FleetxLiveFleetVehicle> = {},
): FleetxLiveFleetVehicle {
  return {
    accountId: 10,
    vehicleId: 2141764,
    groupId: 20,
    vehicleNumber: "MH48CB0069",
    vehicleName: "Truck 69",
    vehicleMake: "TATA",
    vehicleModel: "LPT 3518",
    fuelType: "DIESEL",
    vehicleYear: 2022,
    vehicleTypeValue: "Truck",
    driverId: 30,
    driverName: "Driver",
    speed: 0,
    status: "PARKED",
    currentStatus: "PARKED",
    latitude: 19.218257,
    longitude: 72.855591,
    totalFuelConsumption: 100,
    totalOdometer: 50_000,
    mileage: 4.5,
    currentKm: 22,
    lastUpdatedAt: 1_784_627_741_000,
    lastStatusTime: 1_784_627_740_000,
    lastAccOn: 1_784_627_000_000,
    durationEngineOn: 120,
    deviceId: "device-secret",
    providerCode: "provider-secret",
    eta: 99,
    distance: 42,
    otherAttributes: {
      battery: "12.8",
      ignition: "false",
      rssi: "18",
      sat: "12",
      imei: "imei-secret",
      sim: "sim-secret",
      firmware: "firmware-secret",
      unrestrictedProviderData: "private",
    },
    ...overrides,
  };
}

function liveFleet(vehicle: FleetxLiveFleetVehicle): FleetxLiveFleetResponse {
  return {
    totalVehicles: 1,
    runningVehicles: 0,
    idleVehicles: 0,
    parkedVehicles: 1,
    removedVehicles: 0,
    inshopVehicles: 0,
    disconnectedVehicles: 0,
    unreachableVehicles: 0,
    immobilisedVehicles: 0,
    nopowerVehicles: 0,
    standbyVehicles: 0,
    batteryDischargedVehicles: 0,
    utilization: 4,
    alarms: 1,
    dtc: 0,
    expiry: 123,
    zeroExpiry: false,
    timezone: "Asia/Kolkata",
    currency: "INR",
    fleetType: "COMMERCIAL",
    fuelSensorDisconnected: 0,
    fuelSensorStuck: 0,
    fuelSensorWorking: 1,
    fuelSensorUncalibrated: 0,
    vehicles: [vehicle],
    upstreamPrivateAddition: "not-public",
  };
}

function latestTripResponse(): FleetxLatestTripResponse {
  const trip = {
    deviceId: "trip-device-secret",
    accountId: 10,
    groupId: 20,
    driverId: 30,
    vehicleId: 2141764,
    vehicleNumber: "MH48CB0069",
    vehicleName: "Truck 69",
    vehicleMake: "TATA",
    vehicleModel: "LPT 3518",
    vehicleYear: 2022,
    fuelType: "DIESEL",
    driverName: "Driver",
    tripId: "trip-1",
    sDate: "2026-07-21 12:27:01",
    eDate: "2026-07-21 15:25:41",
    sAddress: "",
    eAddress: "Borivali West, Mumbai",
    sLat: 19.1,
    sLon: 72.8,
    eLat: 19.2182,
    eLon: 72.8555,
    sOdo: 49_977,
    eOdo: 50_000,
    sFuel: 60,
    eFuel: 55,
    tOdo: 22.73,
    tFuel: 5,
    mileage: 4.5,
    duration: 10_720,
    status: true,
    haltTrip: false,
    alarm: 2,
    dtc: 1,
    score: 88,
  };
  const route = {
    deviceId: "route-device-secret",
    accountId: 10,
    groupId: 20,
    driverId: 30,
    vehicleId: 2141764,
    vehicleNumber: "MH48CB0069",
    vehicleName: "Truck 69",
    vehicleMake: "TATA",
    vehicleModel: "LPT 3518",
    vehicleYear: 2022,
    fuelType: "DIESEL",
    driverName: "Driver",
    type: "GPS",
    latitude: 19.2,
    longitude: 72.8,
    speed: 30,
    timeStamp: "2026-07-21 14:55:40",
    serverTime: 1_784_625_940_000,
    status: "NEW_PROVIDER_STATUS",
    otherAttributes: { imei: "route-imei-secret" },
  };

  return {
    trip,
    routes: [route],
    liveData: liveVehicle(),
  } as unknown as FleetxLatestTripResponse;
}

describe("Fleetx normalization", () => {
  it("normalizes supported timestamps and retains an unavailable state", () => {
    const epochMilliseconds = 1_784_627_741_000;

    assert.equal(
      normalizeTimestamp(epochMilliseconds),
      new Date(epochMilliseconds).toISOString(),
    );
    assert.equal(
      normalizeTimestamp(epochMilliseconds / 1_000),
      new Date(epochMilliseconds).toISOString(),
    );
    assert.equal(
      normalizeTimestamp("2026-07-21 14:58:14"),
      "2026-07-21T14:58:14.000Z",
    );
    assert.equal(
      normalizeTimestamp("2026-07-21T14:58:14+05:30"),
      "2026-07-21T09:28:14.000Z",
    );
    assert.equal(normalizeTimestamp("not-a-date"), null);
    assert.equal(normalizeTimestamp(""), null);
    assert.equal(normalizeTimestamp(Number.NaN), null);
  });

  it("maps aliases and unknown statuses while preserving raw values in views", () => {
    assert.equal(normalizeVehicleStatus("no power"), "NO_POWER");
    assert.equal(normalizeVehicleStatus("BATTERY-DISCHARGED"), "BATTERY_DISCHARGED");
    assert.equal(normalizeVehicleStatus("immobilized"), "IMMOBILISED");
    assert.equal(normalizeVehicleStatus("NEW_PROVIDER_STATUS"), "UNKNOWN");

    const vehicle = toFleetVehicleViewModel(
      liveVehicle({ status: "NEW_PROVIDER_STATUS" }),
    );
    assert.equal(vehicle.rawStatus, "NEW_PROVIDER_STATUS");
    assert.equal(vehicle.statusCategory, "UNKNOWN");
  });

  it("uses a trimmed address or falls back to formatted coordinates", () => {
    assert.deepEqual(normalizeLocation(19.218257, 72.855591, "  Mumbai  "), {
      latitude: 19.218257,
      longitude: 72.855591,
      address: "Mumbai",
      label: "Mumbai",
    });
    assert.equal(
      normalizeLocation(19.218257, 72.855591).label,
      "19.218257, 72.855591",
    );
    assert.deepEqual(normalizeLocation(0, 0), {
      latitude: null,
      longitude: null,
      address: null,
      label: "Location unavailable",
    });
  });

  it("creates smaller fleet views without provider or device secrets", () => {
    const raw = liveFleet(liveVehicle({ address: undefined }));
    const view = toFleetSnapshotViewModel(raw);
    const serialized = JSON.stringify(view);

    assert.ok(serialized.length < JSON.stringify(raw).length);
    assert.doesNotMatch(
      serialized,
      /accountId|groupId|driverId|deviceId|providerCode|imei|sim|firmware|eta|distance|upstreamPrivateAddition/,
    );
    assert.equal(view.vehicles[0].location.label, "19.218257, 72.855591");
    assert.deepEqual(view.vehicles[0].deviceAttributes, {
      battery: "12.8",
      ignition: "false",
      rssi: "18",
      sat: "12",
    });
    assert.equal(view.utilization, raw.utilization);
    assert.equal(view.vehicles[0].mileage, raw.vehicles[0].mileage);
  });

  it("normalizes latest-trip data without recalculating reported metrics", () => {
    const raw = latestTripResponse();
    const view = toLatestTripViewModel(raw);
    const serialized = JSON.stringify(view);

    assert.equal(view.trip.tOdo, 22.73);
    assert.equal(view.trip.tFuel, 5);
    assert.equal(view.trip.mileage, 4.5);
    assert.equal(view.trip.duration, 10_720);
    assert.equal(view.trip.alarm, 2);
    assert.equal(view.trip.dtc, 1);
    assert.equal(view.trip.score, 88);
    assert.equal(view.trip.sDate, "2026-07-21T12:27:01.000Z");
    assert.equal(view.trip.startLocation.label, "19.1, 72.8");
    assert.equal(view.routes[0].statusCategory, "UNKNOWN");
    assert.equal(view.routes[0].serverTime, 1_784_625_940_000);
    assert.doesNotMatch(
      serialized,
      /accountId|groupId|driverId|deviceId|imei|sim|firmware|haltTrip/,
    );
  });
});
