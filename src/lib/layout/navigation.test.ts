import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  dashboardNavigation,
  getDashboardPageTitle,
  isDashboardRouteActive,
} from "./navigation";

describe("dashboard navigation", () => {
  it("exposes the overview and fleet destinations", () => {
    assert.deepEqual(
      dashboardNavigation.map(({ href, label }) => ({ href, label })),
      [
        { href: "/dashboard", label: "Overview" },
        { href: "/fleet", label: "Fleet" },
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
  });

  it("provides stable shell page titles", () => {
    assert.equal(getDashboardPageTitle("/dashboard"), "Overview");
    assert.equal(getDashboardPageTitle("/fleet"), "Fleet");
    assert.equal(getDashboardPageTitle("/fleet/vehicle-1"), "Fleet");
    assert.equal(getDashboardPageTitle("/unexpected"), "Dashboard");
  });
});
