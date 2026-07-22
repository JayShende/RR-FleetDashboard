import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  APPLICATION_ERROR_CODES,
  isStaleAfterFailedRefresh,
  resolveApiErrorPresentation,
  sanitizeErrorMessage,
} from "./client-error";

describe("sanitizeErrorMessage", () => {
  it("returns the fallback when the message looks like it contains secrets", () => {
    assert.equal(
      sanitizeErrorMessage("Bearer abc.def.ghi leaked", "Safe fallback"),
      "Safe fallback",
    );
    assert.equal(
      sanitizeErrorMessage("ADMIN_PASSWORD=secret", "Safe fallback"),
      "Safe fallback",
    );
  });

  it("keeps safe operator-facing messages", () => {
    assert.equal(
      sanitizeErrorMessage("Fleetx did not respond in time.", "fallback"),
      "Fleetx did not respond in time.",
    );
  });
});

describe("resolveApiErrorPresentation", () => {
  it("maps session expiry for UNAUTHORIZED without retry", () => {
    const presentation = resolveApiErrorPresentation({
      code: APPLICATION_ERROR_CODES.unauthorized,
      message: "Authentication required.",
    });

    assert.equal(presentation.sessionExpired, true);
    assert.equal(presentation.recoverable, false);
    assert.equal(presentation.title, "Session expired");
    assert.doesNotMatch(presentation.description, /Bearer|token|password/i);
  });

  it("maps Fleetx authentication failure without leaking configuration", () => {
    const presentation = resolveApiErrorPresentation({
      code: APPLICATION_ERROR_CODES.authenticationFailed,
      message: "Fleetx authentication failed. token=abc",
    });

    assert.equal(presentation.recoverable, false);
    assert.equal(presentation.sessionExpired, false);
    assert.match(presentation.description, /administrator/i);
    assert.doesNotMatch(presentation.description, /token=abc/i);
  });

  it("marks timeout and network failures as recoverable", () => {
    const timeout = resolveApiErrorPresentation({
      code: APPLICATION_ERROR_CODES.timeout,
      message: "Fleetx did not respond in time.",
    });
    const network = resolveApiErrorPresentation({
      code: APPLICATION_ERROR_CODES.network,
      message: "Fleetx could not be reached.",
    });

    assert.equal(timeout.recoverable, true);
    assert.equal(network.recoverable, true);
  });

  it("uses empty tone for inaccessible vehicles and missing latest trips", () => {
    const inaccessible = resolveApiErrorPresentation({
      code: APPLICATION_ERROR_CODES.vehicleInaccessible,
    });
    const noTrip = resolveApiErrorPresentation({
      code: APPLICATION_ERROR_CODES.noLatestData,
    });

    assert.equal(inaccessible.tone, "empty");
    assert.equal(inaccessible.recoverable, false);
    assert.equal(noTrip.tone, "empty");
    assert.equal(noTrip.recoverable, false);
  });

  it("maps invalid upstream responses to a safe recoverable error", () => {
    const presentation = resolveApiErrorPresentation({
      code: APPLICATION_ERROR_CODES.invalidResponse,
      message: '{"error_description":"raw upstream body"}',
    });

    assert.equal(presentation.recoverable, true);
    assert.doesNotMatch(presentation.description, /error_description|raw upstream/i);
  });
});

describe("isStaleAfterFailedRefresh", () => {
  it("keeps prior data flagged as stale when a refresh fails", () => {
    assert.equal(
      isStaleAfterFailedRefresh(true, { code: "NETWORK_ERROR" }),
      true,
    );
    assert.equal(isStaleAfterFailedRefresh(false, { code: "NETWORK_ERROR" }), false);
    assert.equal(isStaleAfterFailedRefresh(true, null), false);
  });
});
