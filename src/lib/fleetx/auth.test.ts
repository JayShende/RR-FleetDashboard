import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FleetxAuthenticationError,
  authenticateFleetx,
  type FleetxLoginDependencies,
} from "./auth";
import { FleetxInvalidResponseError } from "./errors";

const TEST_ENV: FleetxLoginDependencies["env"] = {
  FLEETX_BASE_URL: "https://api.fleetx.example",
  FLEETX_BASIC_AUTH: "sensitive-basic-credential",
  FLEETX_USERNAME: "sensitive-user",
  FLEETX_PASSWORD: "sensitive-password",
  FLEETX_REQUEST_TIMEOUT_MS: 100,
};

function createFetch(
  implementation: (
    input: URL | RequestInfo,
    init?: RequestInit,
  ) => Promise<Response>,
): typeof globalThis.fetch {
  return implementation as typeof globalThis.fetch;
}

describe("Fleetx authentication", () => {
  it("sends multipart password login with Basic authorization", async () => {
    let capturedInput: URL | RequestInfo | undefined;
    let capturedInit: RequestInit | undefined;
    const fetch = createFetch(async (input, init) => {
      capturedInput = input;
      capturedInit = init;

      return Response.json({
        access_token: "fleetx-access-token",
        token_type: "bearer",
        scope: "sensitive-scope",
        role: "ROLE_MANAGER",
        contact_roles: [],
        modules: ["analytics"],
      });
    });

    const token = await authenticateFleetx({ env: TEST_ENV, fetch });

    assert.equal(token, "fleetx-access-token");
    assert.equal(String(capturedInput), "https://api.fleetx.example/api/v1/login");
    assert.equal(capturedInit?.method, "POST");
    assert.equal(capturedInit?.cache, "no-store");
    assert.ok(capturedInit?.signal instanceof AbortSignal);
    assert.equal(
      new Headers(capturedInit?.headers).get("authorization"),
      `Basic ${TEST_ENV.FLEETX_BASIC_AUTH}`,
    );
    assert.equal(
      new Headers(capturedInit?.headers).has("content-type"),
      false,
      "fetch must generate the multipart boundary",
    );
    assert.ok(capturedInit?.body instanceof FormData);
    assert.equal(capturedInit.body.get("username"), TEST_ENV.FLEETX_USERNAME);
    assert.equal(capturedInit.body.get("password"), TEST_ENV.FLEETX_PASSWORD);
    assert.equal(capturedInit.body.get("grant_type"), "password");
  });

  it("returns only access_token from a larger sensitive response", async () => {
    const fetch = createFetch(async () =>
      Response.json({
        access_token: "only-returned-value",
        token_type: "bearer",
        scope: "must-not-be-returned",
        role: "ROLE_MANAGER",
        contact_roles: [{ sensitive: true }],
        modules: ["analytics", "private-module"],
        futureSensitiveField: "must-not-be-returned",
      }),
    );

    const result = await authenticateFleetx({ env: TEST_ENV, fetch });

    assert.equal(typeof result, "string");
    assert.equal(result, "only-returned-value");
  });

  it("uses a redacted error and does not log credentials or responses", async () => {
    const loggedValues: unknown[] = [];
    const originalError = console.error;
    const originalLog = console.log;
    console.error = (...values: unknown[]) => {
      loggedValues.push(...values);
    };
    console.log = (...values: unknown[]) => {
      loggedValues.push(...values);
    };

    try {
      const fetch = createFetch(
        async () =>
          new Response(
            JSON.stringify({
              error: "invalid_grant",
              password: TEST_ENV.FLEETX_PASSWORD,
              access_token: "upstream-sensitive-token",
            }),
            { status: 401 },
          ),
      );

      await assert.rejects(
        authenticateFleetx({ env: TEST_ENV, fetch }),
        (error: unknown) => {
          assert.ok(error instanceof FleetxAuthenticationError);
          assert.equal(error.message, "Fleetx authentication failed.");

          for (const secret of [
            TEST_ENV.FLEETX_BASIC_AUTH,
            TEST_ENV.FLEETX_USERNAME,
            TEST_ENV.FLEETX_PASSWORD,
            "upstream-sensitive-token",
          ]) {
            assert.equal(error.message.includes(secret), false);
          }

          return true;
        },
      );
      assert.deepEqual(loggedValues, []);
    } finally {
      console.error = originalError;
      console.log = originalLog;
    }
  });

  it("rejects malformed successful responses with a safe schema error", async () => {
    const fetch = createFetch(async () =>
      Response.json({
        access_token: "",
        diagnostic: "sensitive upstream diagnostic",
      }),
    );

    await assert.rejects(
      authenticateFleetx({ env: TEST_ENV, fetch }),
      FleetxInvalidResponseError,
    );
  });
});
