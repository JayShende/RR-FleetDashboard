import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AuthenticationRequiredError } from "@/lib/auth/require-session";
import {
  FleetxAuthenticationError,
  FleetxInvalidRequestError,
  FleetxNoLatestDataError,
  FleetxTimeoutError,
  FleetxVehicleInaccessibleError,
} from "@/lib/fleetx/errors";
import type { FleetxLiveFleetResponse } from "@/lib/fleetx/types";

import { createFleetSnapshotCache } from "../cache/fleet-snapshot";
import { apiSuccess, mapApplicationError, PRIVATE_NO_STORE_HEADERS } from "./responses";

describe("fleet API responses", () => {
  it("returns a success envelope with private no-store cache headers", async () => {
    const response = apiSuccess({ totalVehicles: 1 });
    const body = (await response.json()) as { data: { totalVehicles: number } };

    assert.deepEqual(body, { data: { totalVehicles: 1 } });
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("Cache-Control"),
      PRIVATE_NO_STORE_HEADERS["Cache-Control"],
    );
  });

  it("maps authentication and validation failures to safe status codes", async () => {
    const unauthorized = mapApplicationError(new AuthenticationRequiredError());
    const invalidRequest = mapApplicationError(new FleetxInvalidRequestError());
    const vehicleMissing = mapApplicationError(
      new FleetxVehicleInaccessibleError(),
    );
    const noLatestData = mapApplicationError(new FleetxNoLatestDataError());
    const timeout = mapApplicationError(new FleetxTimeoutError());
    const upstreamAuth = mapApplicationError(new FleetxAuthenticationError());

    assert.equal(unauthorized.status, 401);
    assert.equal(invalidRequest.status, 400);
    assert.equal(vehicleMissing.status, 404);
    assert.equal(noLatestData.status, 404);
    assert.equal(timeout.status, 504);
    assert.equal(upstreamAuth.status, 502);

    const unauthorizedBody = (await unauthorized.json()) as {
      error: { code: string; message: string };
    };
    assert.equal(unauthorizedBody.error.code, "UNAUTHORIZED");
    assert.doesNotMatch(
      JSON.stringify(unauthorizedBody),
      /Bearer|token|password|secret/i,
    );
  });
});

describe("fleet snapshot cache", () => {
  it("deduplicates concurrent fleet requests and reuses a short-lived snapshot", async () => {
    let fetchCount = 0;
    let now = 0;
    const fleetResponse = {
      totalVehicles: 1,
      runningVehicles: 0,
      idleVehicles: 0,
      parkedVehicles: 1,
      removedVehicles: 0,
      inshopVehicles: 0,
      disconnectedVehicles: 0,
      unreachableVehicles: 0,
      immobilisedVehicles: 0,
      nopowerVehicles: 0,
      standbyVehicles: 0,
      batteryDischargedVehicles: 0,
      utilization: 0,
      alarms: 0,
      dtc: 0,
      fuelSensorDisconnected: 0,
      fuelSensorStuck: 0,
      fuelSensorWorking: 0,
      fuelSensorUncalibrated: 0,
      vehicles: [],
    } satisfies FleetxLiveFleetResponse;

    const cache = createFleetSnapshotCache({
      ttlMs: 1_000,
      now: () => now,
      fetchFleet: async () => {
        fetchCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));
        return fleetResponse;
      },
    });

    const [first, second] = await Promise.all([
      cache.getSnapshot(),
      cache.getSnapshot(),
    ]);

    assert.equal(fetchCount, 1);
    assert.equal(first.totalVehicles, 1);
    assert.equal(second.totalVehicles, 1);

    await cache.getSnapshot();
    assert.equal(fetchCount, 1);

    now = 1_500;
    await cache.getSnapshot();
    assert.equal(fetchCount, 2);
  });
});
