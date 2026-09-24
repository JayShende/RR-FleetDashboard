import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  ENGINE_OFF_GAP_MS,
  estimateDieselConsumption,
  splitSpeedTimeline,
  TRUCK_CLASS_KM_PER_LITER,
} from "./consumption";

describe("diesel class rates", () => {
  it("uses the unweighted mean km/L of every filled reference route", () => {
    assert.ok(Math.abs(TRUCK_CLASS_KM_PER_LITER["6"] - 2.7911) < 0.001);
    assert.ok(Math.abs(TRUCK_CLASS_KM_PER_LITER["10"] - 2.3745) < 0.001);
    assert.ok(Math.abs(TRUCK_CLASS_KM_PER_LITER["12"] - 1.8598) < 0.001);
  });
});

describe("splitSpeedTimeline", () => {
  it("counts speed above 2 km/h as moving and 0 to 2 km/h as idle", () => {
    const start = 0;
    const split = splitSpeedTimeline([
      { atMs: start, speed: 40 },
      { atMs: start + 5 * 60 * 1000, speed: 1 },
      { atMs: start + 10 * 60 * 1000, speed: 0 },
      { atMs: start + 15 * 60 * 1000, speed: 30 },
    ]);

    assert.equal(split.movingMs, 5 * 60 * 1000);
    assert.equal(split.idleMs, 10 * 60 * 1000);
    assert.equal(split.engineOffMs, 0);
  });

  it("counts a gap longer than 10 minutes as engine off", () => {
    const split = splitSpeedTimeline([
      { atMs: 0, speed: 0 },
      { atMs: ENGINE_OFF_GAP_MS + 1, speed: 40 },
    ]);

    assert.equal(split.engineOffMs, ENGINE_OFF_GAP_MS + 1);
    assert.equal(split.idleMs, 0);
    assert.equal(split.movingMs, 0);
  });
});

describe("estimateDieselConsumption", () => {
  it("divides kilometers by the class km/L and does not add idle liters", () => {
    const estimate = estimateDieselConsumption("6", 27.911, [
      { atMs: 0, speed: 0 },
      { atMs: 5 * 60 * 1000, speed: 0 },
    ]);

    assert.ok(Math.abs((estimate.liters ?? 0) - 10) < 0.01);
    assert.equal(estimate.idleMs, 5 * 60 * 1000);
  });

  it("leaves liters empty when distance is missing", () => {
    const estimate = estimateDieselConsumption("12", null, []);

    assert.equal(estimate.liters, null);
  });
});
