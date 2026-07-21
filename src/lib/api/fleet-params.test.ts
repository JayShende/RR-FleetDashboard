import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseLatestTripQuery,
  parseVehicleNumberParam,
} from "./fleet-params";

describe("fleet API parameter validation", () => {
  it("accepts trimmed vehicle numbers and rejects empty values", () => {
    assert.equal(parseVehicleNumberParam("  MH48CB0069  "), "MH48CB0069");
    assert.equal(parseVehicleNumberParam(""), null);
    assert.equal(parseVehicleNumberParam("   "), null);
    assert.equal(parseVehicleNumberParam(undefined), null);
  });

  it("requires a positive integer vehicleId", () => {
    assert.deepEqual(
      parseLatestTripQuery(new URLSearchParams({ vehicleId: "2141764" })),
      { ok: true, vehicleId: 2141764 },
    );
    assert.deepEqual(
      parseLatestTripQuery(
        new URLSearchParams({
          vehicleId: "2141764",
          timeAfter: "1784625929001",
        }),
      ),
      { ok: true, vehicleId: 2141764, timeAfter: 1784625929001 },
    );
    assert.equal(
      parseLatestTripQuery(new URLSearchParams()).ok,
      false,
    );
    assert.equal(
      parseLatestTripQuery(new URLSearchParams({ vehicleId: "" })).ok,
      false,
    );
    assert.equal(
      parseLatestTripQuery(new URLSearchParams({ vehicleId: "0" })).ok,
      false,
    );
    assert.equal(
      parseLatestTripQuery(new URLSearchParams({ vehicleId: "-1" })).ok,
      false,
    );
    assert.equal(
      parseLatestTripQuery(new URLSearchParams({ vehicleId: "1.5" })).ok,
      false,
    );
    assert.equal(
      parseLatestTripQuery(new URLSearchParams({ vehicleId: "abc" })).ok,
      false,
    );
  });

  it("validates optional timeAfter before Fleetx is called", () => {
    assert.equal(
      parseLatestTripQuery(
        new URLSearchParams({ vehicleId: "2141764", timeAfter: "" }),
      ).ok,
      false,
    );
    assert.equal(
      parseLatestTripQuery(
        new URLSearchParams({ vehicleId: "2141764", timeAfter: "-1" }),
      ).ok,
      false,
    );
    assert.equal(
      parseLatestTripQuery(
        new URLSearchParams({ vehicleId: "2141764", timeAfter: "1.5" }),
      ).ok,
      false,
    );
    assert.deepEqual(
      parseLatestTripQuery(
        new URLSearchParams({ vehicleId: "2141764", timeAfter: "0" }),
      ),
      { ok: true, vehicleId: 2141764, timeAfter: 0 },
    );
  });
});
