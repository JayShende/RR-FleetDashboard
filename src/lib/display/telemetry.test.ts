import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatReportedDuration,
  formatReportedSpeed,
  formatStatusCategory,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";

describe("telemetry display helpers", () => {
  it("formats normalized status categories for operators", () => {
    assert.equal(formatStatusCategory("NO_POWER"), "No power");
    assert.equal(formatStatusCategory("BATTERY_DISCHARGED"), "Battery discharged");
  });

  it("preserves unavailable speed values", () => {
    assert.equal(formatReportedSpeed(undefined), UNAVAILABLE_METRIC_LABEL);
    assert.equal(formatReportedSpeed(0), "0");
  });

  it("returns null for unavailable reported durations", () => {
    assert.equal(formatReportedDuration(undefined), null);
    assert.equal(formatReportedDuration(3600), "3,600");
  });

  it("formats telemetry timestamps when present", () => {
    assert.equal(
      formatTelemetryTimestamp("2026-07-21T10:15:00.000Z"),
      new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "medium",
      }).format(new Date("2026-07-21T10:15:00.000Z")),
    );
    assert.equal(formatTelemetryTimestamp(null), UNAVAILABLE_METRIC_LABEL);
  });
});
