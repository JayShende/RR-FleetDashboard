import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FleetxClient, type FleetxRequester } from "./client";
import { FleetxInvalidRequestError } from "./errors";
import type { FleetxRequestOptions } from "./request";
import {
  fleetxLatestTripResponseSchema,
  fleetxLiveFleetResponseSchema,
  fleetxLiveVehicleResponseSchema,
} from "./schemas";

function createCapturingRequester(
  requests: FleetxRequestOptions<unknown>[],
): FleetxRequester {
  return async <T>(options: FleetxRequestOptions<T>): Promise<T> => {
    requests.push(options as FleetxRequestOptions<unknown>);
    return {} as T;
  };
}

describe("Fleetx client", () => {
  it("routes the fleet-wide call through the shared request path", async () => {
    const requests: FleetxRequestOptions<unknown>[] = [];
    const client = new FleetxClient({
      request: createCapturingRequester(requests),
    });

    await client.getRealtimeFleet();

    assert.equal(requests.length, 1);
    assert.equal(requests[0].path, "/api/v1/analytics/live");
    assert.equal(requests[0].schema, fleetxLiveFleetResponseSchema);
    assert.equal(requests[0].notFoundKind, undefined);
  });

  it("trims and URL-encodes vehicle numbers", async () => {
    const requests: FleetxRequestOptions<unknown>[] = [];
    const client = new FleetxClient({
      request: createCapturingRequester(requests),
    });

    await client.getRealtimeVehicle("  MH 04/LE#8924  ");

    assert.equal(
      requests[0].path,
      "/api/v1/analytics/live/byNumber/MH%2004%2FLE%238924",
    );
    assert.equal(requests[0].schema, fleetxLiveVehicleResponseSchema);
    assert.equal(requests[0].notFoundKind, "vehicle");
  });

  it("builds latest-trip requests with optional timeAfter", async () => {
    const requests: FleetxRequestOptions<unknown>[] = [];
    const client = new FleetxClient({
      request: createCapturingRequester(requests),
    });

    await client.getLatestTrip(2141764);
    await client.getLatestTrip(2141764, 1784625929001);

    assert.equal(
      requests[0].path,
      "/api/v1/trips/latest/?vehicleId=2141764",
    );
    assert.equal(
      requests[1].path,
      "/api/v1/trips/latest/?vehicleId=2141764&timeAfter=1784625929001",
    );
    assert.equal(requests[0].schema, fleetxLatestTripResponseSchema);
    assert.equal(requests[0].notFoundKind, "latest-trip");
  });

  it("rejects invalid parameters before making a Fleetx request", () => {
    const requests: FleetxRequestOptions<unknown>[] = [];
    const client = new FleetxClient({
      request: createCapturingRequester(requests),
    });

    for (const vehicleId of [0, -1, 1.5, Number.NaN, Number.MAX_VALUE]) {
      assert.throws(
        () => client.getLatestTrip(vehicleId),
        FleetxInvalidRequestError,
      );
    }

    for (const timeAfter of [-1, 1.5, Number.NaN, Number.MAX_VALUE]) {
      assert.throws(
        () => client.getLatestTrip(1, timeAfter),
        FleetxInvalidRequestError,
      );
    }

    assert.throws(
      () => client.getRealtimeVehicle("   "),
      FleetxInvalidRequestError,
    );
    assert.equal(requests.length, 0);
  });
});
