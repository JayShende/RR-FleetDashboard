import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import {
  FleetxAuthenticationError,
  FleetxInvalidResponseError,
  FleetxNetworkError,
  FleetxNoLatestDataError,
  FleetxTimeoutError,
  FleetxUpstreamError,
  FleetxVehicleInaccessibleError,
} from "./errors";
import {
  requestFleetx,
  type FleetxRequestDependencies,
} from "./request";

const responseSchema = z.object({ value: z.string() });

function createFetch(
  implementation: (
    input: URL | RequestInfo,
    init?: RequestInit,
  ) => Promise<Response>,
): typeof globalThis.fetch {
  return implementation as typeof globalThis.fetch;
}

function createDependencies(
  overrides: Partial<FleetxRequestDependencies> = {},
): FleetxRequestDependencies {
  return {
    fetch: createFetch(async () => Response.json({ value: "ok" })),
    env: {
      FLEETX_BASE_URL: "https://api.fleetx.example",
      FLEETX_REQUEST_TIMEOUT_MS: 100,
    },
    getAccessToken: async () => "token-1",
    invalidateAccessToken: () => undefined,
    ...overrides,
  };
}

describe("Fleetx shared request path", () => {
  it("sends an authenticated uncached GET and validates its response", async () => {
    let capturedInput: URL | RequestInfo | undefined;
    let capturedInit: RequestInit | undefined;
    const dependencies = createDependencies({
      fetch: createFetch(async (input, init) => {
        capturedInput = input;
        capturedInit = init;
        return Response.json({ value: "validated" });
      }),
    });

    const result = await requestFleetx(
      { path: "/api/v1/analytics/live", schema: responseSchema },
      dependencies,
    );

    assert.deepEqual(result, { value: "validated" });
    assert.equal(
      String(capturedInput),
      "https://api.fleetx.example/api/v1/analytics/live",
    );
    assert.equal(capturedInit?.method, "GET");
    assert.equal(capturedInit?.cache, "no-store");
    assert.equal(
      new Headers(capturedInit?.headers).get("authorization"),
      "Bearer token-1",
    );
    assert.ok(capturedInit?.signal instanceof AbortSignal);
  });

  it("invalidates and reauthenticates exactly once after an analytics 401", async () => {
    const tokens = ["expired-token", "fresh-token"];
    const sentTokens: string[] = [];
    const invalidatedTokens: Array<string | undefined> = [];
    let tokenCalls = 0;
    let fetchCalls = 0;
    const dependencies = createDependencies({
      getAccessToken: async () => tokens[tokenCalls++] ?? "unexpected-token",
      invalidateAccessToken: (token) => invalidatedTokens.push(token),
      fetch: createFetch(async (_input, init) => {
        fetchCalls += 1;
        sentTokens.push(
          new Headers(init?.headers).get("authorization") ?? "missing",
        );
        return fetchCalls === 1
          ? new Response(null, { status: 401 })
          : Response.json({ value: "retried" });
      }),
    });

    const result = await requestFleetx(
      { path: "/api/v1/analytics/live", schema: responseSchema },
      dependencies,
    );

    assert.deepEqual(result, { value: "retried" });
    assert.equal(fetchCalls, 2);
    assert.equal(tokenCalls, 2);
    assert.deepEqual(invalidatedTokens, ["expired-token"]);
    assert.deepEqual(sentTokens, [
      "Bearer expired-token",
      "Bearer fresh-token",
    ]);
  });

  it("does not retry again when the replacement token also receives 401", async () => {
    let tokenCalls = 0;
    let fetchCalls = 0;
    const invalidatedTokens: Array<string | undefined> = [];
    const dependencies = createDependencies({
      getAccessToken: async () => `token-${++tokenCalls}`,
      invalidateAccessToken: (token) => invalidatedTokens.push(token),
      fetch: createFetch(async () => {
        fetchCalls += 1;
        return new Response(null, { status: 401 });
      }),
    });

    await assert.rejects(
      requestFleetx(
        { path: "/api/v1/analytics/live", schema: responseSchema },
        dependencies,
      ),
      FleetxAuthenticationError,
    );
    assert.equal(fetchCalls, 2);
    assert.equal(tokenCalls, 2);
    assert.deepEqual(invalidatedTokens, ["token-1", "token-2"]);
  });

  it("does not retry authentication failures from the login path", async () => {
    let loginCalls = 0;
    let fetchCalls = 0;
    const dependencies = createDependencies({
      getAccessToken: async () => {
        loginCalls += 1;
        throw new FleetxAuthenticationError();
      },
      fetch: createFetch(async () => {
        fetchCalls += 1;
        return Response.json({ value: "unexpected" });
      }),
    });

    await assert.rejects(
      requestFleetx(
        { path: "/api/v1/analytics/live", schema: responseSchema },
        dependencies,
      ),
      FleetxAuthenticationError,
    );
    assert.equal(loginCalls, 1);
    assert.equal(fetchCalls, 0);
  });

  it("keeps vehicle and latest-trip 404 failures distinguishable", async () => {
    const dependencies = createDependencies({
      fetch: createFetch(async () => new Response(null, { status: 404 })),
    });

    await assert.rejects(
      requestFleetx(
        {
          path: "/api/v1/analytics/live/byNumber/UNKNOWN",
          schema: responseSchema,
          notFoundKind: "vehicle",
        },
        dependencies,
      ),
      FleetxVehicleInaccessibleError,
    );
    await assert.rejects(
      requestFleetx(
        {
          path: "/api/v1/trips/latest/?vehicleId=999",
          schema: responseSchema,
          notFoundKind: "latest-trip",
        },
        dependencies,
      ),
      FleetxNoLatestDataError,
    );
  });

  it("converts network, timeout, malformed JSON, and schema failures", async () => {
    await assert.rejects(
      requestFleetx(
        { path: "/network", schema: responseSchema },
        createDependencies({
          fetch: createFetch(async () => {
            throw new TypeError("sensitive network diagnostic");
          }),
        }),
      ),
      FleetxNetworkError,
    );

    await assert.rejects(
      requestFleetx(
        { path: "/timeout", schema: responseSchema },
        createDependencies({
          env: {
            FLEETX_BASE_URL: "https://api.fleetx.example",
            FLEETX_REQUEST_TIMEOUT_MS: 5,
          },
          fetch: createFetch(
            async (_input, init) =>
              new Promise<Response>((_resolve, reject) => {
                init?.signal?.addEventListener("abort", () => {
                  reject(new DOMException("timed out", "TimeoutError"));
                });
              }),
          ),
        }),
      ),
      FleetxTimeoutError,
    );

    await assert.rejects(
      requestFleetx(
        { path: "/malformed", schema: responseSchema },
        createDependencies({
          fetch: createFetch(
            async () =>
              new Response("not-json", {
                headers: { "Content-Type": "application/json" },
              }),
          ),
        }),
      ),
      FleetxInvalidResponseError,
    );

    await assert.rejects(
      requestFleetx(
        { path: "/wrong-shape", schema: responseSchema },
        createDependencies({
          fetch: createFetch(async () =>
            Response.json({
              access_token: "sensitive-token",
              fullBody: "must not enter the error",
            }),
          ),
        }),
      ),
      (error: unknown) => {
        assert.ok(error instanceof FleetxInvalidResponseError);
        assert.equal(error.message.includes("sensitive-token"), false);
        assert.equal(error.message.includes("must not enter the error"), false);
        return true;
      },
    );
  });

  it("maps non-authentication HTTP failures without exposing their bodies", async () => {
    const secret = "upstream-sensitive-body";

    await assert.rejects(
      requestFleetx(
        { path: "/failure", schema: responseSchema },
        createDependencies({
          fetch: createFetch(
            async () => new Response(secret, { status: 500 }),
          ),
        }),
      ),
      (error: unknown) => {
        assert.ok(error instanceof FleetxUpstreamError);
        assert.equal(error.message.includes(secret), false);
        return true;
      },
    );
  });
});
