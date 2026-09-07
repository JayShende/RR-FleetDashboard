import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "vitest";

import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

import {
  captureFleetHistoryTick,
  shouldCaptureVehicle,
  toFleetHistorySnapshot,
} from "./capture";
import {
  getFleetHistoryRoot,
  getIstDateParts,
  resolveFleetHistoryFilePath,
  sanitizeVehicleNumberForFilename,
} from "./paths";
import {
  assertSingleVehicleUpload,
  FleetHistoryUploadError,
  parseFleetHistoryUpload,
} from "./parse-upload";
import { appendFleetHistorySnapshot } from "./storage";
import { fleetHistorySnapshotsToRoutePoints } from "./to-route-points";
import {
  fleetHistorySnapshotsToTripSummary,
  getFleetHistoryUploadMetadata,
} from "./to-trip-summary";
import type { FleetHistorySnapshot } from "./types";

function createVehicle(
  overrides: Partial<FleetVehicleViewModel> = {},
): FleetVehicleViewModel {
  return {
    vehicleId: 2141764,
    vehicleNumber: "MH48CB0069",
    vehicleName: "Truck 69",
    vehicleMake: "TATA",
    vehicleModel: "LPT 3518",
    vehicleYear: 2022,
    vehicleType: "TRUCK",
    fuelType: "DIESEL",
    driverName: "Driver One",
    speed: 42,
    rawStatus: "Running",
    statusCategory: "RUNNING",
    rawCurrentStatus: "Running",
    currentStatusCategory: "RUNNING",
    location: {
      latitude: 19.076,
      longitude: 72.8777,
      address: "Mumbai, Maharashtra",
      label: "Mumbai, Maharashtra",
    },
    totalFuelConsumption: 100,
    totalOdometer: 50_000,
    mileage: 4.5,
    currentKm: 120,
    lastUpdatedAt: "2026-07-22T08:00:00.000Z",
    lastStatusTime: "2026-07-22T08:00:00.000Z",
    lastAccOn: "2026-07-22T07:00:00.000Z",
    durationEngineOn: 3600,
    deviceAttributes: {},
    ...overrides,
  };
}

function createSnapshot(
  overrides: Partial<FleetHistorySnapshot> = {},
): FleetHistorySnapshot {
  return {
    capturedAt: "2026-07-22T08:00:00.000Z",
    vehicleId: 2141764,
    vehicleNumber: "MH48CB0069",
    latitude: 19.076,
    longitude: 72.8777,
    speed: 42,
    rawStatus: "Running",
    statusCategory: "RUNNING",
    address: "Mumbai, Maharashtra",
    driverName: "Driver One",
    lastUpdatedAt: "2026-07-22T08:00:00.000Z",
    ...overrides,
  };
}

describe("fleet history paths", () => {
  it("resolves IST calendar folders and sanitizes vehicle numbers", () => {
    const parts = getIstDateParts(new Date("2026-07-22T04:30:00.000Z"));

    assert.equal(parts.year, "2026");
    assert.equal(parts.month, "07");
    assert.equal(parts.dayFolder, "2026-07-22");
    assert.equal(
      sanitizeVehicleNumberForFilename(" MH/48:CB*0069 "),
      "MH_48_CB_0069",
    );
    assert.equal(
      resolveFleetHistoryFilePath(
        "./fleethistory",
        "MH48CB0069",
        new Date("2026-07-22T04:30:00.000Z"),
      ),
      path.join("fleethistory", "2026", "07", "2026-07-22", "MH48CB0069.json"),
    );
    assert.equal(getFleetHistoryRoot({}), "./fleethistory");
    assert.equal(
      getFleetHistoryRoot({ FLEET_HISTORY_ROOT: "D:/captures" }),
      "D:/captures",
    );
  });
});

describe("fleet history storage", () => {
  it("appends snapshots to a JSON array without corrupting prior data", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "fleet-history-"));
    const filePath = path.join(tempDir, "2026", "07", "2026-07-22", "truck.json");
    const first = createSnapshot({ capturedAt: "2026-07-22T08:00:00.000Z" });
    const second = createSnapshot({
      capturedAt: "2026-07-22T08:05:00.000Z",
      latitude: 19.1,
      longitude: 72.9,
    });

    try {
      const firstWrite = await appendFleetHistorySnapshot(filePath, first);
      const secondWrite = await appendFleetHistorySnapshot(filePath, second);

      assert.equal(firstWrite.created, true);
      assert.equal(secondWrite.created, false);

      const content = await readFile(filePath, "utf8");
      const parsed = JSON.parse(content) as FleetHistorySnapshot[];

      assert.equal(parsed.length, 2);
      assert.deepEqual(parsed[0], first);
      assert.deepEqual(parsed[1], second);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});

describe("fleet history capture", () => {
  it("captures only RUNNING and IDLE trucks with valid GPS", async () => {
    assert.equal(
      shouldCaptureVehicle(createVehicle({ currentStatusCategory: "RUNNING" })),
      true,
    );
    assert.equal(
      shouldCaptureVehicle(createVehicle({ currentStatusCategory: "IDLE" })),
      true,
    );
    assert.equal(
      shouldCaptureVehicle(createVehicle({ currentStatusCategory: "PARKED" })),
      false,
    );
    assert.equal(
      shouldCaptureVehicle(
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

    const capturedAt = new Date("2026-07-22T08:00:00.000Z");
    const snapshot = toFleetHistorySnapshot(createVehicle(), capturedAt);

    assert.equal(snapshot.vehicleNumber, "MH48CB0069");
    assert.equal(snapshot.latitude, 19.076);
    assert.equal(snapshot.statusCategory, "RUNNING");
    assert.equal(snapshot.totalOdometer, 50_000);

    const writes: Array<{ filePath: string; snapshot: FleetHistorySnapshot }> =
      [];
    const logs: string[] = [];

    const result = await captureFleetHistoryTick({
      now: () => capturedAt,
      root: "./fleethistory",
      log: (message) => {
        logs.push(message);
      },
      appendSnapshot: async (filePath, nextSnapshot) => {
        writes.push({ filePath, snapshot: nextSnapshot });
        return { created: writes.length === 1 };
      },
      getSnapshot: async () => ({
        totalVehicles: 3,
        runningVehicles: 1,
        idleVehicles: 1,
        parkedVehicles: 1,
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
        vehicles: [
          createVehicle({ currentStatusCategory: "RUNNING" }),
          createVehicle({
            vehicleId: 2,
            vehicleNumber: "MH12IDLE01",
            currentStatusCategory: "IDLE",
          }),
          createVehicle({
            vehicleId: 3,
            vehicleNumber: "MH12PARK01",
            currentStatusCategory: "PARKED",
          }),
        ],
      }),
    });

    assert.equal(result.captured, 2);
    assert.equal(result.skipped, 1);
    assert.equal(result.errors.length, 0);
    assert.equal(writes.length, 2);
    assert.equal(logs.length, 2);
    assert.match(logs[0]!, /\[fleet-history\] created /);
    assert.match(logs[1]!, /\[fleet-history\] appended /);
  });
});

describe("fleet history upload parsing", () => {
  it("parses JSON array uploads with clear validation errors", () => {
    const snapshots = [
      createSnapshot({ capturedAt: "2026-07-22T08:00:00.000Z" }),
      createSnapshot({
        capturedAt: "2026-07-22T08:05:00.000Z",
        latitude: 19.1,
        longitude: 72.9,
      }),
    ];

    assert.deepEqual(
      parseFleetHistoryUpload("day.json", JSON.stringify(snapshots)),
      snapshots,
    );

    assert.throws(
      () => parseFleetHistoryUpload("day.txt", "{}"),
      (error: unknown) => {
        assert.ok(error instanceof FleetHistoryUploadError);
        assert.match(error.message, /Upload a captured \.json day file/);
        return true;
      },
    );

    assert.throws(
      () => parseFleetHistoryUpload("day.jsonl", "[]"),
      (error: unknown) => {
        assert.ok(error instanceof FleetHistoryUploadError);
        assert.match(error.message, /Upload a captured \.json day file/);
        return true;
      },
    );

    const lambdaStyleSnapshots = parseFleetHistoryUpload(
      "day.json",
      JSON.stringify([
        {
          ...createSnapshot(),
          lastUpdatedAt: 1784984688000,
        },
      ]),
    );

    assert.equal(typeof lambdaStyleSnapshots[0]?.lastUpdatedAt, "string");
    assert.match(lambdaStyleSnapshots[0]?.lastUpdatedAt ?? "", /^\d{4}-/);

    const odometerAliasSnapshots = parseFleetHistoryUpload(
      "day.json",
      JSON.stringify([
        {
          ...createSnapshot(),
          odometer: "50123.5",
        },
      ]),
    );

    assert.equal(odometerAliasSnapshots[0]?.totalOdometer, 50123.5);

    assert.throws(
      () =>
        assertSingleVehicleUpload([
          createSnapshot({ vehicleId: 1, vehicleNumber: "A" }),
          createSnapshot({ vehicleId: 2, vehicleNumber: "B" }),
        ]),
      (error: unknown) => {
        assert.ok(error instanceof FleetHistoryUploadError);
        assert.match(error.message, /one vehicle day file/);
        return true;
      },
    );
  });
});

describe("fleet history route adapters", () => {
  it("builds sorted route points and synthetic trip markers", () => {
    const snapshots = [
      createSnapshot({ capturedAt: "2026-07-22T08:05:00.000Z", latitude: 19.2 }),
      createSnapshot({ capturedAt: "2026-07-22T08:00:00.000Z", latitude: 19.1 }),
    ];

    const routes = fleetHistorySnapshotsToRoutePoints(snapshots);
    const trip = fleetHistorySnapshotsToTripSummary(snapshots);
    const metadata = getFleetHistoryUploadMetadata(snapshots);

    assert.equal(routes.length, 2);
    assert.equal(routes[0]?.location.latitude, 19.1);
    assert.equal(routes[1]?.location.latitude, 19.2);
    assert.equal(trip?.vehicleNumber, "MH48CB0069");
    assert.equal(trip?.startLocation.latitude, 19.1);
    assert.equal(trip?.endLocation.latitude, 19.2);
    assert.equal(metadata.snapshotCount, 2);
    assert.equal(metadata.driverName, "Driver One");
  });
});
