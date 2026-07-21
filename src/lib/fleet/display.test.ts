import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";
import { formatReportedDuration } from "@/lib/display/telemetry";
import {
  formatCoordinatePair,
  formatReportedDeviceValue,
  formatTextField,
  formatVehicleYear,
  getVisibleDeviceAttributes,
} from "@/lib/fleet/display";

describe("truck detail display helpers", () => {
  it("formats text and year fields without inventing values", () => {
    assert.equal(formatTextField("  Truck Alpha  "), "Truck Alpha");
    assert.equal(formatTextField(""), UNAVAILABLE_METRIC_LABEL);
    assert.equal(formatVehicleYear(2022), "2,022");
    assert.equal(formatVehicleYear(0), UNAVAILABLE_METRIC_LABEL);
  });

  it("formats coordinate pairs for operator display", () => {
    assert.equal(formatCoordinatePair(19.218257, 72.855591), "19.218257, 72.855591");
    assert.equal(formatCoordinatePair(null, 72.855591), UNAVAILABLE_METRIC_LABEL);
  });

  it("returns null for unavailable engine-on duration", () => {
    assert.equal(formatReportedDuration(undefined), null);
    assert.equal(formatReportedDuration(Number.NaN), null);
    assert.equal(formatReportedDuration(1800), "1,800");
  });

  it("formats approved device attribute values", () => {
    assert.equal(formatReportedDeviceValue(true), "On");
    assert.equal(formatReportedDeviceValue(false), "Off");
    assert.equal(formatReportedDeviceValue(12.4), "12.4");
    assert.equal(formatReportedDeviceValue("-70"), "-70");
  });

  it("returns only supplied approved device attributes", () => {
    assert.deepEqual(
      getVisibleDeviceAttributes({
        battery: 12.4,
        ignition: true,
        rssi: -70,
      }),
      [
        { key: "battery", label: "Battery", value: "12.4" },
        { key: "ignition", label: "Ignition", value: "On" },
        { key: "rssi", label: "RSSI", value: "-70" },
      ],
    );
    assert.deepEqual(getVisibleDeviceAttributes({}), []);
  });

  it("does not expose motion or other unrestricted attributes", () => {
    const visible = getVisibleDeviceAttributes({
      motion: true,
      battery: "12.8",
    });

    assert.equal(visible.length, 1);
    assert.equal(visible[0]?.key, "battery");
  });
});
