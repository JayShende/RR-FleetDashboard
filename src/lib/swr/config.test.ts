import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FLEET_REFRESH_INTERVAL_MS,
  LATEST_TRIP_REFRESH_INTERVAL_MS,
  fleetSnapshotSwrConfig,
  swrProviderConfig,
} from "./config";

describe("SWR polling config", () => {
  it("polls the fleet snapshot every 60 seconds", () => {
    assert.equal(FLEET_REFRESH_INTERVAL_MS, 60_000);
    assert.equal(fleetSnapshotSwrConfig.refreshInterval, 60_000);
  });

  it("polls the selected latest trip every 30 seconds", () => {
    assert.equal(LATEST_TRIP_REFRESH_INTERVAL_MS, 30_000);
  });

  it("pauses hidden-tab polling and revalidates on focus", () => {
    assert.equal(swrProviderConfig.refreshWhenHidden, false);
    assert.equal(swrProviderConfig.revalidateOnFocus, true);
    assert.equal(fleetSnapshotSwrConfig.refreshWhenHidden, false);
    assert.equal(fleetSnapshotSwrConfig.revalidateOnFocus, true);
  });

  it("keeps previous valid data during refresh errors", () => {
    assert.equal(swrProviderConfig.keepPreviousData, true);
    assert.equal(fleetSnapshotSwrConfig.keepPreviousData, true);
    assert.equal(swrProviderConfig.shouldRetryOnError, false);
  });
});
