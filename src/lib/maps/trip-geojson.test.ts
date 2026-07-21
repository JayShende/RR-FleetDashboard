import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  FleetVehicleViewModel,
  LatestTripSummaryViewModel,
  RoutePointViewModel,
} from "@/lib/fleetx/view-models";
import { OUT_OF_SCOPE_REQUIREMENTS } from "@/lib/fleetx/scope";

import {
  collectTripMapCoordinates,
  hasTripMapContent,
  isMappableLocation,
  toTripMapGeoJson,
  toTripMarkersGeoJson,
  toTripRouteLine,
  TRIP_MARKER_LABELS,
} from "./trip-geojson";

function createTrip(
  overrides: Partial<LatestTripSummaryViewModel> = {},
): LatestTripSummaryViewModel {
  return {
    tripId: "trip-1",
    vehicleId: 2141764,
    vehicleNumber: "MH12AB1234",
    vehicleName: "Truck 1",
    vehicleMake: "Tata",
    vehicleModel: "LPT",
    vehicleYear: 2022,
    fuelType: "Diesel",
    driverName: "Ramesh Kumar",
    sDate: "2026-07-21T06:00:00.000Z",
    eDate: "2026-07-21T10:00:00.000Z",
    startLocation: {
      latitude: 18.5204,
      longitude: 73.8567,
      address: "Pune, Maharashtra",
      label: "Pune, Maharashtra",
    },
    endLocation: {
      latitude: 19.076,
      longitude: 72.8777,
      address: "Mumbai, Maharashtra",
      label: "Mumbai, Maharashtra",
    },
    sOdo: 1000,
    eOdo: 1450,
    sFuel: 50,
    eFuel: 40,
    tOdo: 450,
    tFuel: 10,
    mileage: 4.2,
    duration: 14400,
    alarm: 0,
    dtc: 0,
    score: 90,
    ...overrides,
  };
}

function createLiveData(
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
      latitude: 19.2183,
      longitude: 72.9781,
      address: "Thane, Maharashtra",
      label: "Thane, Maharashtra",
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

function createRoutePoint(
  latitude: number,
  longitude: number,
  pointIndex = 0,
): RoutePointViewModel {
  return {
    type: "GPS",
    location: {
      latitude,
      longitude,
      address: null,
      label: `${latitude}, ${longitude}`,
    },
    speed: 35 + pointIndex,
    timeStamp: `2026-07-21T0${6 + pointIndex}:00:00.000Z`,
    serverTime: 1_000_000 + pointIndex,
    serverTimeIso: `2026-07-21T0${6 + pointIndex}:00:00.000Z`,
    rawStatus: "Running",
    statusCategory: "RUNNING",
  };
}

describe("trip geojson conversion", () => {
  it("builds a travelled polyline from ordered route points", () => {
    const routes = [
      createRoutePoint(18.5204, 73.8567, 0),
      createRoutePoint(18.7, 73.9, 1),
      createRoutePoint(19.076, 72.8777, 2),
    ];
    const line = toTripRouteLine(routes);

    assert.ok(line);
    assert.equal(line.geometry.type, "LineString");
    assert.equal(line.geometry.coordinates.length, 3);
    assert.deepEqual(line.geometry.coordinates[0], [73.8567, 18.5204]);
  });

  it("returns null for a route line with fewer than two valid points", () => {
    assert.equal(toTripRouteLine([createRoutePoint(18.5204, 73.8567)]), null);
    assert.equal(toTripRouteLine([]), null);
  });

  it("creates separate start, end, and current markers", () => {
    const markers = toTripMarkersGeoJson(createTrip(), createLiveData());

    assert.equal(markers.features.length, 3);

    const kinds = markers.features.map((feature) => feature.properties.markerKind);
    assert.deepEqual(kinds.sort(), ["current", "end", "start"]);
  });

  it("permits markers when the travelled route is empty", () => {
    const geoJson = toTripMapGeoJson(createTrip(), [], createLiveData());

    assert.equal(geoJson.routeLine, null);
    assert.equal(geoJson.routePoints.features.length, 0);
    assert.equal(geoJson.markers.features.length, 3);
    assert.equal(hasTripMapContent(geoJson), true);
  });

  it("skips invalid coordinates without failing the collection", () => {
    const geoJson = toTripMapGeoJson(
      createTrip({
        startLocation: {
          latitude: 0,
          longitude: 0,
          address: null,
          label: "Location unavailable",
        },
      }),
      [
        createRoutePoint(0, 0),
        createRoutePoint(19.076, 72.8777, 1),
      ],
      createLiveData(),
    );

    assert.equal(geoJson.routeLine, null);
    assert.equal(geoJson.routePoints.features.length, 1);
    assert.equal(
      geoJson.markers.features.some(
        (feature) => feature.properties.markerKind === "start",
      ),
      false,
    );
    assert.equal(
      geoJson.markers.features.some(
        (feature) => feature.properties.markerKind === "current",
      ),
      true,
    );
  });

  it("collects coordinates for bounds fitting", () => {
    const geoJson = toTripMapGeoJson(
      createTrip(),
      [
        createRoutePoint(18.5204, 73.8567, 0),
        createRoutePoint(19.076, 72.8777, 1),
      ],
      createLiveData(),
    );
    const coordinates = collectTripMapCoordinates(geoJson);

    assert.ok(coordinates.length >= 5);
    assert.ok(coordinates.some(([lng, lat]) => lng === 72.9781 && lat === 19.2183));
  });

  it("identifies mappable locations from normalized coordinates", () => {
    assert.equal(
      isMappableLocation({
        latitude: 18.5204,
        longitude: 73.8567,
        address: null,
        label: "18.5204, 73.8567",
      }),
      true,
    );
    assert.equal(
      isMappableLocation({
        latitude: null,
        longitude: null,
        address: null,
        label: "Location unavailable",
      }),
      false,
    );
  });

  it("uses marker labels that avoid planned-route language", () => {
    const forbidden = OUT_OF_SCOPE_REQUIREMENTS.filter((requirement) =>
      ["planned destination", "planned route", "destination ETA", "remaining distance"].includes(
        requirement,
      ),
    );

    for (const label of Object.values(TRIP_MARKER_LABELS)) {
      const normalized = label.toLowerCase();

      for (const requirement of forbidden) {
        assert.equal(
          normalized.includes(requirement.toLowerCase()),
          false,
          `Marker label "${label}" must not include "${requirement}".`,
        );
      }
    }

    assert.match(TRIP_MARKER_LABELS.end.toLowerCase(), /latest trip end/);
    assert.match(TRIP_MARKER_LABELS.current.toLowerCase(), /current live location/);
  });
});
