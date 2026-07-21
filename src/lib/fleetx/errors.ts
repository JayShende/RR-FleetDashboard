/**
 * Safe Fleetx error model.
 *
 * Messages are deliberately fixed and must never include upstream response
 * bodies, credentials, bearer tokens, URLs, or provider diagnostics.
 */
export const FLEETX_ERROR_CODES = {
  invalidRequest: "INVALID_REQUEST",
  authentication: "AUTHENTICATION_FAILED",
  timeout: "REQUEST_TIMEOUT",
  network: "NETWORK_ERROR",
  invalidResponse: "INVALID_RESPONSE",
  vehicleInaccessible: "VEHICLE_INACCESSIBLE",
  noLatestData: "NO_LATEST_DATA",
  upstream: "UPSTREAM_ERROR",
} as const;

export type FleetxErrorCode =
  (typeof FLEETX_ERROR_CODES)[keyof typeof FLEETX_ERROR_CODES];

export class FleetxError extends Error {
  readonly name: string = "FleetxError";

  constructor(
    readonly code: FleetxErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export class FleetxInvalidRequestError extends FleetxError {
  readonly name = "FleetxInvalidRequestError";

  constructor() {
    super(FLEETX_ERROR_CODES.invalidRequest, "The Fleetx request is invalid.");
  }
}

export class FleetxAuthenticationError extends FleetxError {
  readonly name = "FleetxAuthenticationError";

  constructor() {
    super(
      FLEETX_ERROR_CODES.authentication,
      "Fleetx authentication failed.",
    );
  }
}

export class FleetxTimeoutError extends FleetxError {
  readonly name = "FleetxTimeoutError";

  constructor() {
    super(FLEETX_ERROR_CODES.timeout, "Fleetx did not respond in time.");
  }
}

export class FleetxNetworkError extends FleetxError {
  readonly name = "FleetxNetworkError";

  constructor() {
    super(FLEETX_ERROR_CODES.network, "Fleetx could not be reached.");
  }
}

export class FleetxInvalidResponseError extends FleetxError {
  readonly name = "FleetxInvalidResponseError";

  constructor() {
    super(
      FLEETX_ERROR_CODES.invalidResponse,
      "Fleetx returned an invalid response.",
    );
  }
}

export class FleetxVehicleInaccessibleError extends FleetxError {
  readonly name = "FleetxVehicleInaccessibleError";

  constructor() {
    super(
      FLEETX_ERROR_CODES.vehicleInaccessible,
      "The vehicle was not found or is inaccessible.",
    );
  }
}

export class FleetxNoLatestDataError extends FleetxError {
  readonly name = "FleetxNoLatestDataError";

  constructor() {
    super(
      FLEETX_ERROR_CODES.noLatestData,
      "No latest trip data is available.",
    );
  }
}

export class FleetxUpstreamError extends FleetxError {
  readonly name = "FleetxUpstreamError";

  constructor() {
    super(
      FLEETX_ERROR_CODES.upstream,
      "Fleetx could not complete the request.",
    );
  }
}
