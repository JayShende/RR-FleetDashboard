import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  dashboardNavigation,
  getDashboardPageTitle,
  isDashboardRouteActive,
} from "./navigation";

describe("dashboard navigation", () => {
  it("exposes the overview, fleet, and fleet history destinations", () => {
    assert.deepEqual(
      dashboardNavigation.map(({ href, label }) => ({ href, label })),
      [
        { href: "/dashboard", label: "Overview" },
        { href: "/fleet", label: "Fleet" },
        { href: "/fleet/history", label: "Fleet history" },
        { href: "/fleet/history/query", label: "History range query" },
      ],
    );
  });

  it("marks fleet detail routes as Fleet without activating Overview", () => {
    assert.equal(isDashboardRouteActive("/fleet/vehicle-1", "/fleet"), true);
    assert.equal(
      isDashboardRouteActive("/fleet/vehicle-1", "/dashboard"),
      false,
    );
    assert.equal(isDashboardRouteActive("/dashboard", "/dashboard"), true);
    assert.equal(isDashboardRouteActive("/fleet/history", "/fleet/history"), true);
    assert.equal(isDashboardRouteActive("/fleet/history", "/fleet"), false);
    assert.equal(
      isDashboardRouteActive("/fleet/history/query", "/fleet/history/query"),
      true,
    );
    assert.equal(
      isDashboardRouteActive("/fleet/history/query", "/fleet/history"),
      false,
    );
  });

  it("provides stable shell page titles", () => {
    assert.equal(getDashboardPageTitle("/dashboard"), "Overview");
    assert.equal(getDashboardPageTitle("/fleet"), "Fleet");
    assert.equal(getDashboardPageTitle("/fleet/vehicle-1"), "Fleet");
    assert.equal(getDashboardPageTitle("/fleet/history"), "Fleet history");
    assert.equal(
      getDashboardPageTitle("/fleet/history/query"),
      "History range query",
    );
    assert.equal(getDashboardPageTitle("/unexpected"), "Dashboard");
  });
});
