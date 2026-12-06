import { describe, expect, it } from "vitest";

import { parseIstDateTimeLocal } from "./ist-datetime";
import {
  buildFleetHistoryS3KeyForVehicleDay,
  filterFleetHistorySnapshotsToTimeRange,
  listIstCalendarDaysOverlappingRange,
} from "./fleet-history-range-utils";
import type { FleetHistorySnapshot } from "./types";

describe("listIstCalendarDaysOverlappingRange", () => {
  it("lists each IST calendar day from start through end inclusive", () => {
    const fromMs = parseIstDateTimeLocal("2026-03-01T22:00")!;
    const toMs = parseIstDateTimeLocal("2026-03-03T01:00")!;

    const days = listIstCalendarDaysOverlappingRange(fromMs, toMs);

    expect(days.map((day) => day.dayFolder)).toEqual([
      "2026-03-01",
      "2026-03-02",
      "2026-03-03",
    ]);
  });

  it("returns a single day when the range stays within one IST date", () => {
    const fromMs = parseIstDateTimeLocal("2026-03-15T09:00")!;
    const toMs = parseIstDateTimeLocal("2026-03-15T18:30")!;

    expect(listIstCalendarDaysOverlappingRange(fromMs, toMs)).toEqual([
      {
        year: "2026",
        month: "03",
        dayFolder: "2026-03-15",
      },
    ]);
  });
});

describe("filterFleetHistorySnapshotsToTimeRange", () => {
  const base: FleetHistorySnapshot = {
    capturedAt: "2026-03-15T04:30:00.000Z",
    vehicleId: 1,
    vehicleNumber: "MH01",
    latitude: 1,
    longitude: 2,
    speed: 10,
    rawStatus: "RUNNING",
    statusCategory: "running",
    address: null,
    driverName: "Driver",
    lastUpdatedAt: null,
  };

  it("keeps snapshots inclusive of both range endpoints", () => {
    const fromMs = Date.parse("2026-03-15T04:00:00.000Z");
    const toMs = Date.parse("2026-03-15T05:00:00.000Z");
    const snapshots = [
      { ...base, capturedAt: "2026-03-15T03:59:59.000Z" },
      { ...base, capturedAt: "2026-03-15T04:00:00.000Z" },
      { ...base, capturedAt: "2026-03-15T05:00:00.000Z" },
      { ...base, capturedAt: "2026-03-15T05:00:01.000Z" },
    ];

    expect(
      filterFleetHistorySnapshotsToTimeRange(snapshots, fromMs, toMs).map(
        (snapshot) => snapshot.capturedAt,
      ),
    ).toEqual(["2026-03-15T04:00:00.000Z", "2026-03-15T05:00:00.000Z"]);
  });
});

describe("buildFleetHistoryS3KeyForVehicleDay", () => {
  it("builds the Lambda day-file key under the configured prefix", () => {
    const key = buildFleetHistoryS3KeyForVehicleDay(
      {
        accessKeyId: "x",
        secretAccessKey: "y",
        region: "ap-south-1",
        bucket: "bucket",
        prefix: "fleethistory/",
      },
      "MH 04 LE 8924",
      {
        year: "2026",
        month: "03",
        dayFolder: "2026-03-15",
      },
    );

    expect(key).toBe("fleethistory/2026/03/2026-03-15/MH_04_LE_8924.json");
  });
});