import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { RoutePointViewModel } from "@/lib/fleetx/view-models";

import {
  buildRouteSpeedChartData,
  formatRouteSpeedChartAxisTime,
} from "./route-speed-chart";

function createRoutePoint(
  overrides: Partial<RoutePointViewModel> = {},
): RoutePointViewModel {
  return {
    type: "GPS",
    location: {
      latitude: 19.076,
      longitude: 72.8777,
      address: null,
      label: "19.076, 72.8777",
    },
    speed: 40,
    timeStamp: "2026-07-21 14:55:40",
    serverTime: 1_784_625_940_000,
    serverTimeIso: "2026-07-21T09:25:40.000Z",
    rawStatus: "RUNNING",
    statusCategory: "RUNNING",
    ...overrides,
  };
}

describe("route speed chart data", () => {
  it("orders valid route points by reported time", () => {
    const data = buildRouteSpeedChartData([
      createRoutePoint({
        timeStamp: "2026-07-21 15:00:00",
        speed: 10,
      }),
      createRoutePoint({
        timeStamp: "2026-07-21 14:55:00",
        speed: 30,
      }),
    ]);

    assert.deepEqual(data, [
      {
        reportedAtMs: Date.parse("2026-07-21 14:55:00"),
        speed: 30,
      },
      {
        reportedAtMs: Date.parse("2026-07-21 15:00:00"),
        speed: 10,
      },
    ]);
  });

  it("skips route points without valid time or speed", () => {
    const data = buildRouteSpeedChartData([
      createRoutePoint({ timeStamp: null, serverTimeIso: null }),
      createRoutePoint({ speed: Number.NaN }),
      createRoutePoint({ speed: 25 }),
    ]);

    assert.equal(data.length, 1);
    assert.equal(data[0]?.speed, 25);
  });

  it("formats axis timestamps compactly", () => {
    const label = formatRouteSpeedChartAxisTime(
      Date.parse("2026-07-21T09:25:40.000Z"),
    );

    assert.match(label, /\d/);
  });
});
