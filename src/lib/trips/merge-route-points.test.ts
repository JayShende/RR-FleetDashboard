import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  LatestTripSummaryViewModel,
  RoutePointViewModel,
} from "@/lib/fleetx/view-models";

import {
  applyLatestTripRouteUpdate,
  dedupeRoutePoints,
  getGreatestServerTime,
  mergeRoutePoints,
  sortRoutePoints,
} from "./merge-route-points";
import { getRoutePointKey } from "./route-point-key";

function createRoutePoint(
  overrides: Partial<RoutePointViewModel> & {
    serverTime?: number | null;
    latitude?: number;
    longitude?: number;
    type?: string;
  } = {},
): RoutePointViewModel {
  const latitude = overrides.latitude ?? 19.1;
  const longitude = overrides.longitude ?? 72.8;

  return {
    type: overrides.type ?? "GPS",
    location: {
      latitude,
      longitude,
      address: null,
      label: `${latitude}, ${longitude}`,
    },
    speed: overrides.speed ?? 30,
    timeStamp: overrides.timeStamp ?? "2026-07-21 14:55:40",
    serverTime:
      overrides.serverTime === undefined
        ? 1_784_625_940_000
        : overrides.serverTime,
    serverTimeIso:
      overrides.serverTimeIso ??
      (overrides.serverTime === null
        ? null
        : "2026-07-21T09:25:40.000Z"),
    rawStatus: overrides.rawStatus ?? "RUNNING",
    statusCategory: overrides.statusCategory ?? "RUNNING",
  };
}

function createTrip(tripId: string): LatestTripSummaryViewModel {
  return {
    tripId,
    vehicleId: 2141764,
    vehicleNumber: "MH48CB0069",
    vehicleName: "Truck 69",
    vehicleMake: "TATA",
    vehicleModel: "LPT 3518",
    vehicleYear: 2022,
    fuelType: "DIESEL",
    driverName: "Driver",
    sDate: "2026-07-21 12:27:01",
    eDate: "2026-07-21 15:25:41",
    startLocation: {
      latitude: 19.1,
      longitude: 72.8,
      address: "Asalpha, Mumbai",
      label: "Asalpha, Mumbai",
    },
    endLocation: {
      latitude: 19.2182,
      longitude: 72.8555,
      address: "Borivali West, Mumbai",
      label: "Borivali West, Mumbai",
    },
    sOdo: 49_977,
    eOdo: 50_000,
    sFuel: 60,
    eFuel: 55,
    tOdo: 22.73,
    tFuel: 5,
    mileage: 4.5,
    duration: 10_720,
    alarm: 2,
    dtc: 1,
    score: 88,
  };
}

describe("route point key", () => {
  it("builds a stable compound key from server time, coordinates, and type", () => {
    const point = createRoutePoint({
      serverTime: 1_784_625_940_000,
      latitude: 19.2,
      longitude: 72.81,
      type: "GPS",
    });

    assert.equal(
      getRoutePointKey(point),
      "1784625940000|19.2|72.81|GPS",
    );
  });
});

describe("route point ordering and deduplication", () => {
  it("sorts points by validated serverTime before rendering", () => {
    const sorted = sortRoutePoints([
      createRoutePoint({ serverTime: 3, latitude: 19.3 }),
      createRoutePoint({ serverTime: 1, latitude: 19.1 }),
      createRoutePoint({ serverTime: 2, latitude: 19.2 }),
    ]);

    assert.deepEqual(
      sorted.map((point) => point.location.latitude),
      [19.1, 19.2, 19.3],
    );
  });

  it("does not let duplicate points corrupt the travelled path", () => {
    const merged = mergeRoutePoints(
      [createRoutePoint({ serverTime: 1, latitude: 19.1 })],
      [
        createRoutePoint({ serverTime: 1, latitude: 19.1, speed: 10 }),
        createRoutePoint({ serverTime: 2, latitude: 19.2 }),
      ],
    );

    assert.equal(merged.length, 2);
    assert.equal(merged[0]?.speed, 10);
    assert.equal(merged[1]?.location.latitude, 19.2);
  });

  it("orders out-of-order incremental points into one path", () => {
    const merged = mergeRoutePoints(
      [
        createRoutePoint({ serverTime: 1, latitude: 19.1 }),
        createRoutePoint({ serverTime: 3, latitude: 19.3 }),
      ],
      [
        createRoutePoint({ serverTime: 4, latitude: 19.4 }),
        createRoutePoint({ serverTime: 2, latitude: 19.2 }),
      ],
    );

    assert.deepEqual(
      merged.map((point) => point.location.latitude),
      [19.1, 19.2, 19.3, 19.4],
    );
  });

  it("deduplicates identical keys while keeping the latest occurrence", () => {
    const deduped = dedupeRoutePoints([
      createRoutePoint({ serverTime: 5, latitude: 19.5, speed: 20 }),
      createRoutePoint({ serverTime: 5, latitude: 19.5, speed: 45 }),
    ]);

    assert.equal(deduped.length, 1);
    assert.equal(deduped[0]?.speed, 45);
  });
});

describe("latest-trip route state updates", () => {
  it("returns the greatest validated serverTime for the next timeAfter poll", () => {
    assert.equal(
      getGreatestServerTime([
        createRoutePoint({ serverTime: 10 }),
        createRoutePoint({ serverTime: 25 }),
        createRoutePoint({ serverTime: null }),
      ]),
      25,
    );
  });

  it("ignores invalid serverTime values when computing timeAfter", () => {
    assert.equal(
      getGreatestServerTime([
        createRoutePoint({ serverTime: -1 }),
        createRoutePoint({ serverTime: null }),
      ]),
      undefined,
    );
  });

  it("preserves the existing route when an incremental response is empty", () => {
    const existing = [
      createRoutePoint({ serverTime: 1, latitude: 19.1 }),
      createRoutePoint({ serverTime: 2, latitude: 19.2 }),
    ];

    const next = applyLatestTripRouteUpdate(existing, "trip-1", {
      trip: createTrip("trip-1"),
      routes: [],
    });

    assert.deepEqual(
      next.map((point) => point.location.latitude),
      [19.1, 19.2],
    );
  });

  it("clears old route points when tripId changes", () => {
    const existing = [
      createRoutePoint({ serverTime: 1, latitude: 19.1 }),
      createRoutePoint({ serverTime: 2, latitude: 19.2 }),
    ];

    const next = applyLatestTripRouteUpdate(existing, "trip-1", {
      trip: createTrip("trip-2"),
      routes: [createRoutePoint({ serverTime: 10, latitude: 20.1 })],
    });

    assert.deepEqual(
      next.map((point) => point.location.latitude),
      [20.1],
    );
  });

  it("does not connect two trips with one polyline after a trip change", () => {
    const tripOneRoutes = [
      createRoutePoint({ serverTime: 1, latitude: 19.1 }),
      createRoutePoint({ serverTime: 2, latitude: 19.2 }),
    ];

    const tripTwoStart = applyLatestTripRouteUpdate(tripOneRoutes, "trip-1", {
      trip: createTrip("trip-2"),
      routes: [createRoutePoint({ serverTime: 100, latitude: 21.0 })],
    });

    assert.equal(tripTwoStart.length, 1);
    assert.equal(tripTwoStart[0]?.location.latitude, 21.0);
    assert.ok(
      !tripTwoStart.some((point) => point.location.latitude === 19.2),
    );
  });

  it("initializes the travelled route on first load", () => {
    const next = applyLatestTripRouteUpdate([], undefined, {
      trip: createTrip("trip-1"),
      routes: [
        createRoutePoint({ serverTime: 2, latitude: 19.2 }),
        createRoutePoint({ serverTime: 1, latitude: 19.1 }),
      ],
    });

    assert.deepEqual(
      next.map((point) => point.location.latitude),
      [19.1, 19.2],
    );
  });
});
