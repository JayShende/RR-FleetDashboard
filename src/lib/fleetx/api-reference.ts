/**
 * Verified Fleetx API traceability constants.
 *
 * @see context/api/fleetx-api.md — verified API behavior and field definitions
 * @see context/app_main.md — product scope and display rules
 * @see context/implementation_modules.md — implementation order and guardrails
 */

/** Repository-relative path to the verified Fleetx API reference document. */
export const FLEETX_API_REFERENCE_PATH = "context/api/fleetx-api.md" as const;

/** Primary Fleetx REST endpoints covered by the dashboard MVP. */
export const FLEETX_API_ENDPOINTS = {
  login: "POST /api/v1/login",
  liveFleet: "GET /api/v1/analytics/live",
  liveVehicle: "GET /api/v1/analytics/live/byNumber/{vehicleNumber}",
  latestTrip: "GET /api/v1/trips/latest/",
} as const;

/** Alias used by field metadata and UI layers. */
export const FLEETX_API_REFERENCE = FLEETX_API_REFERENCE_PATH;
