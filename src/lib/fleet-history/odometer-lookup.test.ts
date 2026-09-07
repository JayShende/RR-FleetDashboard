import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  combineIstDateTimeLocal,
  formatIstDatePickerLabel,
  formatIstDateTimeLocal,
  formatIstTimePickerLabel,
  fromIstTwelveHour,
  parseIstDateTimeLocal,
  splitIstDateTimeLocal,
  toIstTwelveHour,
} from "./ist-datetime";
import {
  findNearestSnapshot,
  getOdometerTravelBetweenTimestamps,
} from "./odometer-lookup";
import type { FleetHistorySnapshot } from "./types";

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
    totalOdometer: 50_000,
    ...overrides,
  };
}

describe("IST datetime-local conversion", () => {
  it("treats datetime-local values as IST wall clock", () => {
    assert.equal(parseIstDateTimeLocal("2026-07-22T13:30"), Date.parse("2026-07-22T08:00:00.000Z"));
    assert.equal(
      formatIstDateTimeLocal(new Date("2026-07-22T08:00:00.000Z")),
      "2026-07-22T13:30",
    );
    assert.equal(parseIstDateTimeLocal("not-a-date"), null);
    assert.equal(
      formatIstDateTimeLocal(new Date("2026-07-22T03:35:00.000Z")),
      "2026-07-22T09:05",
    );
    assert.deepEqual(splitIstDateTimeLocal("2026-07-22T09:05"), {
      date: "2026-07-22",
      hour: "09",
      minute: "05",
    });
    assert.match(formatIstDatePickerLabel("2026-07-22T13:30") ?? "", /2026/);
    assert.equal(formatIstTimePickerLabel("2026-07-22T13:30"), "1:30 PM");
    assert.equal(formatIstTimePickerLabel("2026-07-22T00:05"), "12:05 AM");
    assert.equal(formatIstTimePickerLabel("2026-07-22T12:00"), "12:00 PM");
    assert.deepEqual(toIstTwelveHour("00", "05"), {
      hour12: "12",
      minute: "05",
      period: "AM",
    });
    assert.deepEqual(fromIstTwelveHour("1", "30", "PM"), {
      hour: "13",
      minute: "30",
    });
    assert.deepEqual(splitIstDateTimeLocal("2026-07-22T13:30"), {
      date: "2026-07-22",
      hour: "13",
      minute: "30",
    });
    assert.equal(
      combineIstDateTimeLocal("2026-07-22", "13", "30"),
      "2026-07-22T13:30",
    );
  });
});

describe("history odometer lookup", () => {
  const snapshots = [
    createSnapshot({
      capturedAt: "2026-07-22T08:00:00.000Z",
      totalOdometer: 50_000,
    }),
    createSnapshot({
      capturedAt: "2026-07-22T08:10:00.000Z",
      totalOdometer: 50_012,
    }),
    createSnapshot({
      capturedAt: "2026-07-22T08:20:00.000Z",
      totalOdometer: 50_040,
    }),
  ];

  it("selects the nearest snapshot and prefers the earlier one on a tie", () => {
    const nearerStart = findNearestSnapshot(
      snapshots,
      Date.parse("2026-07-22T08:03:00.000Z"),
    );
    assert.equal(nearerStart?.snapshot.capturedAt, "2026-07-22T08:00:00.000Z");

    const midpoint = Date.parse("2026-07-22T08:05:00.000Z");
    const tied = findNearestSnapshot(snapshots, midpoint);
    assert.equal(tied?.snapshot.capturedAt, "2026-07-22T08:00:00.000Z");
  });

  it("returns kilometers traveled between nearest start and end odometer readings", () => {
    const result = getOdometerTravelBetweenTimestamps(
      snapshots,
      Date.parse("2026-07-22T08:01:00.000Z"),
      Date.parse("2026-07-22T08:19:00.000Z"),
    );

    assert.equal(result?.start.totalOdometer, 50_000);
    assert.equal(result?.end.totalOdometer, 50_040);
    assert.equal(result?.kilometers, 40);
  });

  it("returns null travel when the range is reversed or odometer is missing", () => {
    assert.equal(
      getOdometerTravelBetweenTimestamps(
        snapshots,
        Date.parse("2026-07-22T08:20:00.000Z"),
        Date.parse("2026-07-22T08:00:00.000Z"),
      ),
      null,
    );

    const withoutOdometer = snapshots.map((snapshot) => ({
      ...snapshot,
      totalOdometer: undefined,
    }));
    const result = getOdometerTravelBetweenTimestamps(
      withoutOdometer,
      Date.parse("2026-07-22T08:00:00.000Z"),
      Date.parse("2026-07-22T08:20:00.000Z"),
    );

    assert.equal(result?.kilometers, null);
    assert.equal(result?.start.totalOdometer, null);
  });
});
