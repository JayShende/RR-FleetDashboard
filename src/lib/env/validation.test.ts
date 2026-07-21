import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { EnvValidationError } from "./errors";
import {
  normalizeAdminEmail,
  parseClientEnv,
  parseServerEnv,
} from "./validation";

const validServerEnv = {
  ADMIN_EMAIL: " Admin@Example.COM ",
  ADMIN_PASSWORD: "super-secret-password-value",
  JWT_SECRET: "abcdefghijklmnopqrstuvwxyz012345",
  FLEETX_BASE_URL: "https://api.fleetx.io",
  FLEETX_BASIC_AUTH: "basic-auth-secret-value",
  FLEETX_USERNAME: "fleetx-user-secret",
  FLEETX_PASSWORD: "fleetx-password-secret",
  FLEETX_REQUEST_TIMEOUT_MS: "30000",
};

describe("parseServerEnv", () => {
  it("parses valid server configuration and normalizes admin email", () => {
    const env = parseServerEnv(validServerEnv);

    assert.equal(env.ADMIN_EMAIL, "admin@example.com");
    assert.equal(env.ADMIN_PASSWORD, validServerEnv.ADMIN_PASSWORD);
    assert.equal(env.FLEETX_REQUEST_TIMEOUT_MS, 30000);
  });

  it("throws a variable-name-only error when a required value is missing", () => {
    assert.throws(
      () =>
        parseServerEnv({
          ...validServerEnv,
          JWT_SECRET: "",
        }),
      (error: unknown) => {
        assert.ok(error instanceof EnvValidationError);
        assert.equal(
          error.message,
          "Missing required environment variable: JWT_SECRET",
        );
        assert.equal(error.message.includes("super-secret"), false);
        return true;
      },
    );
  });

  it("throws without exposing secret values when JWT_SECRET is too short", () => {
    const shortSecret = "too-short-secret-value";

    assert.throws(
      () =>
        parseServerEnv({
          ...validServerEnv,
          JWT_SECRET: shortSecret,
        }),
      (error: unknown) => {
        assert.ok(error instanceof EnvValidationError);
        assert.match(error.message, /^Invalid environment variable: JWT_SECRET/);
        assert.equal(error.message.includes(shortSecret), false);
        return true;
      },
    );
  });

  it("throws without exposing secret values for invalid Fleetx URLs", () => {
    const invalidUrl = "not-a-valid-url-secret";

    assert.throws(
      () =>
        parseServerEnv({
          ...validServerEnv,
          FLEETX_BASE_URL: invalidUrl,
        }),
      (error: unknown) => {
        assert.ok(error instanceof EnvValidationError);
        assert.match(
          error.message,
          /^Invalid environment variable: FLEETX_BASE_URL/,
        );
        assert.equal(error.message.includes(invalidUrl), false);
        return true;
      },
    );
  });
});

describe("parseClientEnv", () => {
  it("parses the Mapbox public token", () => {
    const env = parseClientEnv({
      NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: "pk.test-public-mapbox-token",
    });

    assert.equal(
      env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN,
      "pk.test-public-mapbox-token",
    );
  });

  it("throws a variable-name-only error when the Mapbox token is missing", () => {
    assert.throws(
      () => parseClientEnv({}),
      (error: unknown) => {
        assert.ok(error instanceof EnvValidationError);
        assert.equal(
          error.message,
          "Missing required environment variable: NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN",
        );
        return true;
      },
    );
  });
});

describe("normalizeAdminEmail", () => {
  it("trims and lowercases email addresses for comparison", () => {
    assert.equal(normalizeAdminEmail("  Admin@Example.COM  "), "admin@example.com");
  });
});
