import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { getCurrentTripOdometer } from "./current-trip-odometer";

describe("getCurrentTripOdometer", () => {
  it("subtracts latest-trip start odometer from live total odometer", () => {
    assert.equal(getCurrentTripOdometer(50_120.5, 50_000), 120.5);
    assert.equal(getCurrentTripOdometer(50_000, 50_000), 0);
  });

  it("returns null when either reading is missing or the difference is negative", () => {
    assert.equal(getCurrentTripOdometer(null, 50_000), null);
    assert.equal(getCurrentTripOdometer(50_000, undefined), null);
    assert.equal(getCurrentTripOdometer(Number.NaN, 50_000), null);
    assert.equal(getCurrentTripOdometer(49_000, 50_000), null);
  });
});
