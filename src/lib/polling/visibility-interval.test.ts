import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createVisibilityInterval } from "./visibility-interval";

describe("createVisibilityInterval", () => {
  it("runs onTick immediately when visibility returns", () => {
    let visible = false;
    const ticks: number[] = [];

    const poller = createVisibilityInterval({
      intervalMs: 30_000,
      isVisible: () => visible,
      onTick: () => {
        ticks.push(Date.now());
      },
      setIntervalFn: () => 1 as ReturnType<typeof setInterval>,
      clearIntervalFn: () => {},
    });

    poller.start();
    assert.equal(ticks.length, 0);

    visible = true;
    poller.handleVisibilityChange();

    assert.equal(ticks.length, 1);
  });

  it("stops scheduled polling when the document becomes hidden", () => {
    let visible = true;
    let intervalStarted = false;
    let intervalCleared = false;

    const poller = createVisibilityInterval({
      intervalMs: 30_000,
      isVisible: () => visible,
      onTick: () => {},
      setIntervalFn: () => {
        intervalStarted = true;
        return 1 as ReturnType<typeof setInterval>;
      },
      clearIntervalFn: () => {
        intervalCleared = true;
      },
    });

    poller.start();
    assert.equal(intervalStarted, true);

    visible = false;
    poller.handleVisibilityChange();

    assert.equal(intervalCleared, true);
  });
});
