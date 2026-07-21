import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FleetxInvalidRequestError } from "./errors";
import {
  createLatestTripService,
  type LatestTripRequest,
} from "./latest-trip-service";
import type {
  FleetxLatestTripResponse,
  FleetxLiveFleetVehicle,
} from "./types";

function liveVehicle(): FleetxLiveFleetVehicle {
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
    latitude: 19.2182,
    longitude: 72.8555,
    address: "Borivali West, Mumbai",
    totalFuelConsumption: 100,
    totalOdometer: 50_000,
    mileage: 4.5,
    currentKm: 22.73,
    lastUpdatedAt: "2026-07-21 15:25:41",
    lastStatusTime: "2026-07-21 15:25:41",
    lastAccOn: "2026-07-21 12:27:01",
    durationEngineOn: 10_720,
    otherAttributes: {},
  } as unknown as FleetxLiveFleetVehicle;
}

function latestTripResponse(
  routes: FleetxLatestTripResponse["routes"] = [],
): FleetxLatestTripResponse {
  return {
    trip: {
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
      sAddress: "Asalpha, Mumbai",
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
    },
    routes,
    liveData: liveVehicle(),
  } as unknown as FleetxLatestTripResponse;
}

describe("latest-trip service", () => {
  it("requests the full route on initial fetch without timeAfter", async () => {
    const calls: LatestTripRequest[] = [];
    const service = createLatestTripService({
      fetchLatestTrip: async (vehicleId, timeAfter) => {
        calls.push({ vehicleId, timeAfter });
        return latestTripResponse([
          {
            type: "GPS",
            latitude: 19.2,
            longitude: 72.8,
            speed: 30,
            timeStamp: "2026-07-21 14:55:40",
            serverTime: 1_784_625_940_000,
            status: "RUNNING",
          } as FleetxLatestTripResponse["routes"][number],
        ]);
      },
    });

    const view = await service.fetchLatestTripView({ vehicleId: 2141764 });

    assert.deepEqual(calls, [{ vehicleId: 2141764, timeAfter: undefined }]);
    assert.equal(view.trip.tripId, "trip-1");
    assert.equal(view.routes.length, 1);
    assert.equal(view.liveData.vehicleId, 2141764);
  });

  it("requests incremental route points with timeAfter", async () => {
    const calls: LatestTripRequest[] = [];
    const service = createLatestTripService({
      fetchLatestTrip: async (vehicleId, timeAfter) => {
        calls.push({ vehicleId, timeAfter });
        return latestTripResponse([]);
      },
    });

    const view = await service.fetchLatestTripView({
      vehicleId: 2141764,
      timeAfter: 1_784_625_929_001,
    });

    assert.deepEqual(calls, [
      { vehicleId: 2141764, timeAfter: 1_784_625_929_001 },
    ]);
    assert.deepEqual(view.routes, []);
    assert.equal(view.trip.tripId, "trip-1");
    assert.equal(view.liveData.vehicleNumber, "MH48CB0069");
  });

  it("rejects invalid ids before Fleetx is called", async () => {
    let fetchCount = 0;
    const service = createLatestTripService({
      fetchLatestTrip: async () => {
        fetchCount += 1;
        return latestTripResponse();
      },
    });

    for (const vehicleId of [0, -1, 1.5, Number.NaN]) {
      await assert.rejects(
        async () => service.fetchLatestTripView({ vehicleId }),
        FleetxInvalidRequestError,
      );
    }

    for (const timeAfter of [-1, 1.5, Number.NaN]) {
      await assert.rejects(
        async () =>
          service.fetchLatestTripView({ vehicleId: 2141764, timeAfter }),
        FleetxInvalidRequestError,
      );
    }

    assert.equal(fetchCount, 0);
  });

  it("does not cache repeated requests", async () => {
    let fetchCount = 0;
    const service = createLatestTripService({
      fetchLatestTrip: async () => {
        fetchCount += 1;
        return latestTripResponse();
      },
    });

    await service.fetchLatestTripView({ vehicleId: 2141764 });
    await service.fetchLatestTripView({ vehicleId: 2141764 });

    assert.equal(fetchCount, 2);
  });
});
