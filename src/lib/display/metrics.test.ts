import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatFleetCount,
  formatUtilization,
  isAvailableMetric,
  UNAVAILABLE_METRIC_LABEL,
} from "./metrics";

describe("fleet metric display", () => {
  it("treats missing and invalid values as unavailable", () => {
    assert.equal(isAvailableMetric(undefined), false);
    assert.equal(isAvailableMetric(null), false);
    assert.equal(isAvailableMetric(Number.NaN), false);
    assert.equal(formatFleetCount(undefined), UNAVAILABLE_METRIC_LABEL);
    assert.equal(formatFleetCount(null), UNAVAILABLE_METRIC_LABEL);
    assert.equal(formatUtilization(Number.NaN), UNAVAILABLE_METRIC_LABEL);
  });

  it("preserves legitimate Fleetx zeroes", () => {
    assert.equal(formatFleetCount(0), "0");
    assert.equal(formatUtilization(0), "0%");
  });

  it("formats available counters for display", () => {
    assert.equal(formatFleetCount(338), "338");
    assert.equal(formatUtilization(72.5), "72.5%");
  });
});
