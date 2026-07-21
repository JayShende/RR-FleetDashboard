import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { RoutePointViewModel } from "@/lib/fleetx/view-models";

import { getRoutePointReportedTime } from "./route-timeline-display";
import {
  computeVirtualWindow,
  ROUTE_TIMELINE_OVERSCAN,
  ROUTE_TIMELINE_ROW_HEIGHT_PX,
  ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX,
} from "./route-timeline-window";

function createRoutePoint(
  overrides: Partial<RoutePointViewModel> = {},
): RoutePointViewModel {
  return {
    type: "GPS",
    location: {
      latitude: 19.1,
      longitude: 72.8,
      address: null,
      label: "19.1, 72.8",
    },
    speed: 30,
    timeStamp: overrides.timeStamp ?? "2026-07-21 14:55:40",
    serverTime: overrides.serverTime ?? 1_784_625_940_000,
    serverTimeIso: overrides.serverTimeIso ?? "2026-07-21T09:25:40.000Z",
    rawStatus: overrides.rawStatus ?? "RUNNING",
    statusCategory: overrides.statusCategory ?? "RUNNING",
    ...overrides,
  };
}

describe("route timeline display", () => {
  it("prefers route point timeStamp over serverTimeIso", () => {
    const point = createRoutePoint({
      timeStamp: "2026-07-21 14:55:40",
      serverTimeIso: "2026-07-21T09:25:40.000Z",
    });

    assert.equal(getRoutePointReportedTime(point), "2026-07-21 14:55:40");
  });

  it("falls back to serverTimeIso when timeStamp is absent", () => {
    const point = createRoutePoint({
      timeStamp: null,
      serverTimeIso: "2026-07-21T09:25:40.000Z",
    });

    assert.equal(getRoutePointReportedTime(point), "2026-07-21T09:25:40.000Z");
  });
});

describe("route timeline virtual window", () => {
  it("returns an empty window when there are no route points", () => {
    assert.deepEqual(
      computeVirtualWindow({
        scrollTop: 0,
        viewportHeight: ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX,
        itemCount: 0,
        rowHeight: ROUTE_TIMELINE_ROW_HEIGHT_PX,
        overscan: ROUTE_TIMELINE_OVERSCAN,
      }),
      {
        startIndex: 0,
        endIndex: -1,
        offsetY: 0,
        totalHeight: 0,
      },
    );
  });

  it("keeps approximately one viewport of rows plus overscan for 1,000 points", () => {
    const itemCount = 1_000;
    const window = computeVirtualWindow({
      scrollTop: 0,
      viewportHeight: ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX,
      itemCount,
      rowHeight: ROUTE_TIMELINE_ROW_HEIGHT_PX,
      overscan: ROUTE_TIMELINE_OVERSCAN,
    });

    assert.equal(window.totalHeight, itemCount * ROUTE_TIMELINE_ROW_HEIGHT_PX);
    assert.equal(window.startIndex, 0);
    assert.ok(window.endIndex >= 0);
    assert.ok(
      window.endIndex - window.startIndex + 1 <=
        Math.ceil(ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX / ROUTE_TIMELINE_ROW_HEIGHT_PX) +
          ROUTE_TIMELINE_OVERSCAN * 2,
    );
  });

  it("moves the visible slice when scrolled near the end of a large route", () => {
    const itemCount = 1_000;
    const totalHeight = itemCount * ROUTE_TIMELINE_ROW_HEIGHT_PX;
    const scrollTop = totalHeight - ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX;
    const window = computeVirtualWindow({
      scrollTop,
      viewportHeight: ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX,
      itemCount,
      rowHeight: ROUTE_TIMELINE_ROW_HEIGHT_PX,
      overscan: ROUTE_TIMELINE_OVERSCAN,
    });

    assert.equal(window.endIndex, itemCount - 1);
    assert.ok(window.startIndex > 0);
    assert.equal(window.offsetY, window.startIndex * ROUTE_TIMELINE_ROW_HEIGHT_PX);
  });
});
