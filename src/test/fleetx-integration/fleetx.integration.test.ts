import assert from "node:assert/strict";
import { afterAll, afterEach, beforeAll, describe, it } from "vitest";

import { authenticateFleetx } from "@/lib/fleetx/auth";
import { FleetxClient } from "@/lib/fleetx/client";
import {
  FleetxAuthenticationError,
  FleetxInvalidResponseError,
  FleetxTimeoutError,
  FleetxVehicleInaccessibleError,
  FleetxNoLatestDataError,
} from "@/lib/fleetx/errors";
import { toFleetSnapshotViewModel } from "@/lib/fleetx/view-models";
import { requestFleetx } from "@/lib/fleetx/request";
import { fleetxLiveFleetResponseSchema } from "@/lib/fleetx/schemas";
import { FleetxTokenCache } from "@/lib/fleetx/token-cache";
import { createLatestTripService } from "@/lib/fleetx/latest-trip-service";
import { applyLatestTripRouteUpdate } from "@/lib/trips/merge-route-points";

import { FLEETX_TEST_ENV } from "./fixtures";
import { createFleetxMockState, createFleetxServer } from "./msw-server";

/**
 * Module 25 — Fleetx HTTP integration tests.
 * MSW intercepts every request; live Fleetx is never contacted.
 */
describe("Fleetx MSW integration", () => {
  const state = createFleetxMockState();
  const server = createFleetxServer(state);

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });

  afterEach(() => {
    server.resetHandlers();
    Object.assign(state, createFleetxMockState());
  });

  afterAll(() => {
    server.close();
  });

  it("performs successful multipart login and returns only the access token", async () => {
    const token = await authenticateFleetx({
      env: FLEETX_TEST_ENV,
      fetch: globalThis.fetch,
    });

    assert.equal(token, "token-1");
    assert.equal(state.loginCalls, 1);
  });

  it("reuses a cached token and deduplicates concurrent logins", async () => {
    const cache = new FleetxTokenCache(() =>
      authenticateFleetx({
        env: FLEETX_TEST_ENV,
        fetch: globalThis.fetch,
      }),
    );

    const [first, second] = await Promise.all([
      cache.getToken(),
      cache.getToken(),
    ]);

    assert.equal(first, second);
    assert.equal(state.loginCalls, 1);

    const reused = await cache.getToken();
    assert.equal(reused, first);
    assert.equal(state.loginCalls, 1);
  });

  it("retries analytics once after a 401 and succeeds with a new token", async () => {
    state.analyticsAuthMode = "once-401";
    state.analytics401Remaining = 1;

    const cache = new FleetxTokenCache(() =>
      authenticateFleetx({
        env: FLEETX_TEST_ENV,
        fetch: globalThis.fetch,
      }),
    );

    const body = await requestFleetx(
      {
        path: "/api/v1/analytics/live",
        schema: fleetxLiveFleetResponseSchema,
      },
      {
        fetch: globalThis.fetch,
        env: {
          FLEETX_BASE_URL: FLEETX_TEST_ENV.FLEETX_BASE_URL,
          FLEETX_REQUEST_TIMEOUT_MS: FLEETX_TEST_ENV.FLEETX_REQUEST_TIMEOUT_MS,
        },
        getAccessToken: () => cache.getToken(),
        invalidateAccessToken: (token) => cache.invalidate(token),
      },
    );

    assert.equal(body.totalVehicles, 1);
    assert.equal(state.loginCalls, 2);
    assert.equal(state.analyticsCalls, 2);
    assert.deepEqual(state.issuedTokens, ["token-1", "token-2"]);
  });

  it("stops after one retry when analytics keeps returning 401", async () => {
    state.analyticsAuthMode = "always-401";

    const cache = new FleetxTokenCache(() =>
      authenticateFleetx({
        env: FLEETX_TEST_ENV,
        fetch: globalThis.fetch,
      }),
    );

    await assert.rejects(
      requestFleetx(
        {
          path: "/api/v1/analytics/live",
          schema: fleetxLiveFleetResponseSchema,
        },
        {
          fetch: globalThis.fetch,
          env: {
            FLEETX_BASE_URL: FLEETX_TEST_ENV.FLEETX_BASE_URL,
            FLEETX_REQUEST_TIMEOUT_MS: FLEETX_TEST_ENV.FLEETX_REQUEST_TIMEOUT_MS,
          },
          getAccessToken: () => cache.getToken(),
          invalidateAccessToken: (token) => cache.invalidate(token),
        },
      ),
      FleetxAuthenticationError,
    );

    assert.equal(state.loginCalls, 2);
    assert.equal(state.analyticsCalls, 2);
  });

  it("maps login 401 and 403 to authentication failures without leaking secrets", async () => {
    const logged: unknown[] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args);
    };

    try {
      state.loginOutcome = "unauthorized";
      await assert.rejects(
        authenticateFleetx({ env: FLEETX_TEST_ENV, fetch: globalThis.fetch }),
        (error: unknown) => {
          assert.ok(error instanceof FleetxAuthenticationError);
          assert.doesNotMatch(
            error.message,
            /sensitive|password|token|leaked|test-fleetx/i,
          );
          return true;
        },
      );

      state.loginOutcome = "forbidden";
      await assert.rejects(
        authenticateFleetx({ env: FLEETX_TEST_ENV, fetch: globalThis.fetch }),
        FleetxAuthenticationError,
      );

      assert.equal(logged.length, 0);
    } finally {
      console.error = originalError;
    }
  });

  it("maps request timeouts to FleetxTimeoutError", async () => {
    state.delayMs = 500;

    await assert.rejects(
      authenticateFleetx({
        env: { ...FLEETX_TEST_ENV, FLEETX_REQUEST_TIMEOUT_MS: 50 },
        fetch: globalThis.fetch,
      }),
      FleetxTimeoutError,
    );
  });

  it("normalizes live fleet payloads with missing address and unknown status", async () => {
    const cache = new FleetxTokenCache(() =>
      authenticateFleetx({
        env: FLEETX_TEST_ENV,
        fetch: globalThis.fetch,
      }),
    );

    const client = new FleetxClient({
      request: (options) =>
        requestFleetx(options, {
          fetch: globalThis.fetch,
          env: {
            FLEETX_BASE_URL: FLEETX_TEST_ENV.FLEETX_BASE_URL,
            FLEETX_REQUEST_TIMEOUT_MS: FLEETX_TEST_ENV.FLEETX_REQUEST_TIMEOUT_MS,
          },
          getAccessToken: () => cache.getToken(),
          invalidateAccessToken: (token) => cache.invalidate(token),
        }),
    });

    const raw = await client.getRealtimeFleet();
    const snapshot = toFleetSnapshotViewModel(raw);
    const vehicle = snapshot.vehicles[0];

    assert.equal(vehicle.location.address, null);
    assert.match(vehicle.location.label, /19\.2182/);
    assert.equal(vehicle.statusCategory, "UNKNOWN");
    assert.equal(vehicle.rawStatus, "WEIRD_UPSTREAM_STATUS");
    assert.equal(
      JSON.stringify(snapshot).includes("device-secret-must-not-leak"),
      false,
    );
    assert.equal(JSON.stringify(snapshot).includes("imei-secret"), false);
  });

  it("maps by-number 404 to vehicle inaccessible", async () => {
    const cache = new FleetxTokenCache(() =>
      authenticateFleetx({
        env: FLEETX_TEST_ENV,
        fetch: globalThis.fetch,
      }),
    );

    const client = new FleetxClient({
      request: (options) =>
        requestFleetx(options, {
          fetch: globalThis.fetch,
          env: {
            FLEETX_BASE_URL: FLEETX_TEST_ENV.FLEETX_BASE_URL,
            FLEETX_REQUEST_TIMEOUT_MS: FLEETX_TEST_ENV.FLEETX_REQUEST_TIMEOUT_MS,
          },
          getAccessToken: () => cache.getToken(),
          invalidateAccessToken: (token) => cache.invalidate(token),
        }),
    });

    await assert.rejects(
      client.getRealtimeVehicle("MISSING"),
      FleetxVehicleInaccessibleError,
    );
  });

  it("fetches a full latest trip and an incremental timeAfter update", async () => {
    const cache = new FleetxTokenCache(() =>
      authenticateFleetx({
        env: FLEETX_TEST_ENV,
        fetch: globalThis.fetch,
      }),
    );

    const client = new FleetxClient({
      request: (options) =>
        requestFleetx(options, {
          fetch: globalThis.fetch,
          env: {
            FLEETX_BASE_URL: FLEETX_TEST_ENV.FLEETX_BASE_URL,
            FLEETX_REQUEST_TIMEOUT_MS: FLEETX_TEST_ENV.FLEETX_REQUEST_TIMEOUT_MS,
          },
          getAccessToken: () => cache.getToken(),
          invalidateAccessToken: (token) => cache.invalidate(token),
        }),
    });

    const service = createLatestTripService({
      fetchLatestTrip: (vehicleId, timeAfter) =>
        client.getLatestTrip(vehicleId, timeAfter),
    });

    const full = await service.fetchLatestTripView({ vehicleId: 2141764 });
    assert.equal(full.trip.tripId, "trip-100");
    assert.equal(full.routes.length, 1);
    assert.ok(full.liveData);

    const incremental = await service.fetchLatestTripView({
      vehicleId: 2141764,
      timeAfter: 1784625940000,
    });

    assert.equal(incremental.trip.tripId, "trip-100");
    assert.equal(incremental.routes.length, 0);
    assert.ok(incremental.liveData);

    const merged = applyLatestTripRouteUpdate(
      full.routes,
      full.trip.tripId,
      {
        trip: incremental.trip,
        routes: incremental.routes,
      },
    );

    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.serverTime, 1784625940000);
  });

  it("maps latest-trip 404 to no latest data", async () => {
    const cache = new FleetxTokenCache(() =>
      authenticateFleetx({
        env: FLEETX_TEST_ENV,
        fetch: globalThis.fetch,
      }),
    );

    const client = new FleetxClient({
      request: (options) =>
        requestFleetx(options, {
          fetch: globalThis.fetch,
          env: {
            FLEETX_BASE_URL: FLEETX_TEST_ENV.FLEETX_BASE_URL,
            FLEETX_REQUEST_TIMEOUT_MS: FLEETX_TEST_ENV.FLEETX_REQUEST_TIMEOUT_MS,
          },
          getAccessToken: () => cache.getToken(),
          invalidateAccessToken: (token) => cache.invalidate(token),
        }),
    });

    await assert.rejects(client.getLatestTrip(999), FleetxNoLatestDataError);
  });

  it("rejects invalid upstream schemas without exposing body contents", async () => {
    state.loginOutcome = "invalid";

    await assert.rejects(
      authenticateFleetx({ env: FLEETX_TEST_ENV, fetch: globalThis.fetch }),
      (error: unknown) => {
        assert.ok(error instanceof FleetxInvalidResponseError);
        assert.doesNotMatch(error.message, /diagnostic|bad schema/i);
        return true;
      },
    );
  });
});
