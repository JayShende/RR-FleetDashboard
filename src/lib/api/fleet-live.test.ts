import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FLEET_LIVE_KEY } from "./fleet-live";

describe("fleet live API client", () => {
  it("uses one shared live-fleet endpoint key", () => {
    assert.equal(FLEET_LIVE_KEY, "/api/fleet/live");
  });
});
