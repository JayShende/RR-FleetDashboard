import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  DEFAULT_FLEET_HISTORY_INTERVAL_MINUTES,
  getFleetHistoryCaptureConfig,
  getFleetHistoryIntervalMs,
} from "./config";
import { startFleetHistoryCaptureScheduler } from "./scheduler";

describe("fleet history capture config", () => {
  it("defaults to enabled capture every five minutes", () => {
    const config = getFleetHistoryCaptureConfig({});

    assert.equal(config.enabled, true);
    assert.equal(config.intervalMinutes, DEFAULT_FLEET_HISTORY_INTERVAL_MINUTES);
    assert.equal(getFleetHistoryIntervalMs(config), 300_000);
  });

  it("supports disabling capture and custom intervals", () => {
    const config = getFleetHistoryCaptureConfig({
      FLEET_HISTORY_CAPTURE_ENABLED: "false",
      FLEET_HISTORY_INTERVAL_MINUTES: "10",
    });

    assert.equal(config.enabled, false);
    assert.equal(config.intervalMinutes, 10);
    assert.equal(getFleetHistoryIntervalMs(config), 600_000);
  });
});

describe("fleet history scheduler", () => {
  it("runs an immediate tick and repeats on the configured interval", async () => {
    const logs: string[] = [];
    let intervalCallback: (() => void) | undefined;
    let tickCount = 0;

    const handle = startFleetHistoryCaptureScheduler({
      config: {
        enabled: true,
        intervalMinutes: 5,
      },
      log: (message) => {
        logs.push(message);
      },
      runTick: async () => {
        tickCount += 1;
        logs.push(`[fleet-history] captured=1 skipped=0 errors=0`);
      },
      setIntervalFn: (callback) => {
        intervalCallback = callback as () => void;
        return 1 as unknown as ReturnType<typeof setInterval>;
      },
      clearIntervalFn: () => {},
    });

    assert.ok(handle);
    assert.match(logs[0]!, /scheduler started; interval=5 minute\(s\)/);

    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    assert.equal(tickCount, 1);

    intervalCallback?.();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    assert.equal(tickCount, 2);

    handle?.stop();
    assert.ok(logs.some((entry) => entry.includes("scheduler stopped")));
  });

  it("does not start when capture is disabled", () => {
    const logs: string[] = [];

    const handle = startFleetHistoryCaptureScheduler({
      config: {
        enabled: false,
        intervalMinutes: 5,
      },
      log: (message) => {
        logs.push(message);
      },
    });

    assert.equal(handle, undefined);
    assert.deepEqual(logs, [
      "[fleet-history] scheduler disabled (FLEET_HISTORY_CAPTURE_ENABLED=false)",
    ]);
  });
});
