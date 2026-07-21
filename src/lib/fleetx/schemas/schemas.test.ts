import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ZodError } from "zod";

import {
  fleetxErrorSchema,
  fleetxLatestTripResponseSchema,
  fleetxLiveFleetResponseSchema,
  fleetxLiveFleetVehicleSchema,
  fleetxLiveVehicleResponseSchema,
  fleetxLoginResponseSchema,
} from ".";

const liveFleetVehicle = {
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
  latitude: 19.2182,
  longitude: 72.8555,
  totalFuelConsumption: 100,
  totalOdometer: 50000,
  mileage: 4.5,
  currentKm: 22,
  lastUpdatedAt: 1784627741000,
  lastStatusTime: 1784627740000,
  lastAccOn: 1784627000000,
  durationEngineOn: 120,
  deviceId: "device-1",
  providerCode: "provider",
  eta: 0,
  distance: 0,
  otherAttributes: {
    ignition: "false",
    providerSpecificField: { value: true },
  },
  futureVehicleField: "retained",
};

const liveFleetResponse = {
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
  alarms: 0,
  dtc: 0,
  expiry: 0,
  zeroExpiry: false,
  timezone: "Asia/Kolkata",
  currency: "INR",
  fleetType: "COMMERCIAL",
  fuelSensorDisconnected: 0,
  fuelSensorStuck: 0,
  fuelSensorWorking: 1,
  fuelSensorUncalibrated: 0,
  vehicles: [liveFleetVehicle],
  futureAggregate: 12,
};

const liveVehicleResponse = {
  accountId: 10,
  vehicleId: 2141764,
  groupId: 20,
  vehicleNumber: "MH04LE8924",
  vehicleName: "Truck 24",
  vehicleMake: "TATA",
  vehicleModel: "LPT",
  vehicleYear: 2021,
  vehicleTypeValue: "Truck",
  fuelType: "DIESEL",
  driverId: 30,
  driverName: "Driver",
  speed: 10,
  status: "RUNNING",
  currentStatus: "RUNNING",
  latitude: 19.2172,
  longitude: 72.857,
  totalFuelConsumption: 90,
  totalOdometer: 49000,
  mileage: 5,
  lastUpdatedAt: "2026-07-21 14:58:14",
  lastStatusTime: "2026-07-21 14:57:00",
  lastAccOn: "2026-07-21 14:56:00",
  durationEngineOn: 60,
  otherAttributes: { motion: "true" },
};

const tripSummary = {
  deviceId: "device-1",
  accountId: 10,
  vehicleId: 2141764,
  vehicleNumber: "MH48CB0069",
  vehicleName: "Truck 69",
  vehicleMake: "TATA",
  vehicleModel: "LPT 3518",
  driverName: "Driver",
  vehicleYear: 2022,
  groupId: 20,
  driverId: 30,
  fuelType: "DIESEL",
  tripId: "trip-1",
  year: 2026,
  month: 7,
  week: 30,
  day: 21,
  hour: 12,
  sDate: "2026-07-21 12:27:01",
  sAddress: "Asalpha, Mumbai",
  sLat: 19.1,
  sLon: 72.8,
  sOdo: 49977,
  sFuel: 60,
  eDate: "2026-07-21 15:25:41",
  eAddress: "Borivali West, Mumbai",
  eLat: 19.2182,
  eLon: 72.8555,
  eOdo: 50000,
  eFuel: 55,
  tFuel: 5,
  tOdo: 22.73,
  status: true,
  mileage: 4.5,
  alarm: 0,
  dtc: 0,
  duration: 10720,
  score: 90,
  tOdometerWithFuel: 22.73,
  durationCabinAcOn: 100,
  durationConstructionMachineryOn: 0,
  fuelConsumptionConstructionMachinery: 0,
  tEVSOC: 0,
  haltTrip: false,
};

const routePoint = {
  deviceId: "device-1",
  accountId: 10,
  vehicleId: 2141764,
  vehicleNumber: "MH48CB0069",
  vehicleName: "Truck 69",
  vehicleMake: "TATA",
  vehicleModel: "LPT 3518",
  driverName: "Driver",
  vehicleYear: 2022,
  groupId: 20,
  driverId: 30,
  fuelType: "DIESEL",
  type: "GPS",
  latitude: 19.2,
  longitude: 72.8,
  speed: 30,
  timeStamp: "2026-07-21 14:55:40",
  createDate: "2026-07-21 14:55:41",
  serverTime: 1784625940000,
  status: "RUNNING",
  course: 180,
  currentFuelConsumption: 2,
  totalFuelConsumption: 100,
  currentDEFConsumption: 0,
  totalDEFConsumption: 0,
  tripEVBatteryConsumed: 0,
  tripEVBatteryVoltageConsumed: 0,
  currentOdometer: 10,
  totalOdometer: 50000,
  mileage: 4.5,
  mileageDEF: 0,
  mileageEV: 0,
  mileageEVVoltage: 0,
  rpm: "1200",
  lastAccOn: "2026-07-21 12:27:00",
  gear: 4,
  rpmSlot: 2,
  durationEngineOn: 120,
  otherAttributes: { sat: "12" },
};

describe("Fleetx response contracts", () => {
  it("parses the observed login and error shapes", () => {
    const login = fleetxLoginResponseSchema.parse({
      access_token: "sensitive-token",
      token_type: "bearer",
      scope: "read",
      role: "ROLE_MANAGER",
      contact_roles: [],
      modules: ["analytics"],
      futureLoginField: true,
    });
    const error = fleetxErrorSchema.parse({
      error: "invalid_request",
      error_description: "Vehicle not found",
      upstreamCode: 40401,
    });

    assert.equal(login.futureLoginField, true);
    assert.equal(error.upstreamCode, 40401);
  });

  it("parses fleet and by-vehicle live responses without addresses", () => {
    const fleet = fleetxLiveFleetResponseSchema.parse(liveFleetResponse);
    const vehicle = fleetxLiveVehicleResponseSchema.parse(liveVehicleResponse);

    assert.equal(fleet.vehicles[0].address, undefined);
    assert.equal(vehicle.address, undefined);
    assert.equal(fleet.futureAggregate, 12);
    assert.equal(fleet.vehicles[0].futureVehicleField, "retained");
    assert.deepEqual(fleet.vehicles[0].otherAttributes.providerSpecificField, {
      value: true,
    });
  });

  it("parses live vehicles when driverName is absent", () => {
    const { driverName: _driverName, ...vehicleWithoutDriver } = liveFleetVehicle;

    assert.equal(
      fleetxLiveFleetVehicleSchema.safeParse(vehicleWithoutDriver).success,
      true,
    );
    assert.equal(
      fleetxLiveVehicleResponseSchema.safeParse({
        ...liveVehicleResponse,
        driverName: undefined,
      }).success,
      true,
    );
  });

  it("keeps endpoint-specific timestamp types distinct", () => {
    assert.equal(
      fleetxLiveFleetVehicleSchema.safeParse({
        ...liveFleetVehicle,
        lastUpdatedAt: "2026-07-21 14:58:14",
      }).success,
      false,
    );
    assert.equal(
      fleetxLiveVehicleResponseSchema.safeParse({
        ...liveVehicleResponse,
        lastUpdatedAt: 1784627741000,
      }).success,
      false,
    );
  });

  it("parses latest-trip data, empty routes, and open-ended strings", () => {
    const latestTrip = fleetxLatestTripResponseSchema.parse({
      trip: { ...tripSummary, summaryAddition: "retained" },
      routes: [
        {
          ...routePoint,
          type: "NEW_PROVIDER_POINT",
          status: "NEW_STATUS",
          routeAddition: true,
        },
      ],
      liveData: {
        ...liveFleetVehicle,
        status: "FUTURE_STATUS",
        currentStatus: "FUTURE_CURRENT_STATUS",
      },
      responseAddition: "retained",
    });
    const withoutNewRoutes = fleetxLatestTripResponseSchema.parse({
      trip: tripSummary,
      routes: [],
      liveData: liveFleetVehicle,
    });

    assert.equal(latestTrip.routes[0].type, "NEW_PROVIDER_POINT");
    assert.equal(latestTrip.routes[0].routeAddition, true);
    assert.equal(latestTrip.trip.summaryAddition, "retained");
    assert.equal(latestTrip.responseAddition, "retained");
    assert.deepEqual(withoutNewRoutes.routes, []);
  });

  it("parses in-progress trips when end date and address are omitted", () => {
    const inProgressTrip = fleetxLatestTripResponseSchema.parse({
      trip: {
        ...tripSummary,
        eDate: undefined,
        eAddress: undefined,
        eLat: 0,
        eLon: 0,
        eOdo: 0,
        eFuel: 0,
        status: false,
      },
      routes: [routePoint],
      liveData: liveFleetVehicle,
    });

    assert.equal(inProgressTrip.trip.eDate, undefined);
    assert.equal(inProgressTrip.trip.eAddress, undefined);
    assert.equal(inProgressTrip.trip.eLat, 0);
  });

  it("returns controlled Zod errors for structurally unsafe responses", () => {
    const wrongFleetShape = fleetxLiveFleetResponseSchema.safeParse({
      ...liveFleetResponse,
      vehicles: "not-an-array",
    });

    assert.equal(wrongFleetShape.success, false);
    if (!wrongFleetShape.success) {
      assert.ok(wrongFleetShape.error instanceof ZodError);
      assert.equal(wrongFleetShape.error.issues[0].path[0], "vehicles");
    }

    assert.throws(
      () =>
        fleetxLatestTripResponseSchema.parse({
          trip: tripSummary,
          routes: [{ ...routePoint, latitude: "unsafe" }],
          liveData: liveFleetVehicle,
        }),
      ZodError,
    );
  });
});
