/**
 * Tolerant runtime contracts for the verified Fleetx API response shapes.
 *
 * Required reading before changing schemas or display logic:
 * - {@link ../../../../../context/api/fleetx-api.md} — verified API behavior and field definitions
 * - {@link ../../../../../context/app_main.md} — product scope and display rules
 * - {@link ../../../../../context/implementation_modules.md} — implementation order and guardrails
 */

export {
  FLEETX_API_ENDPOINTS,
  FLEETX_API_REFERENCE,
  FLEETX_API_REFERENCE_PATH,
} from "../api-reference";

export {
  fleetxDeviceAttributesSchema,
  fleetxErrorSchema,
} from "./common";
export {
  fleetxLatestTripResponseSchema,
  fleetxRoutePointSchema,
  fleetxTripSummarySchema,
} from "./latest-trip";
export {
  fleetxLiveFleetResponseSchema,
  fleetxLiveFleetVehicleSchema,
} from "./live-fleet";
export { fleetxLiveVehicleResponseSchema } from "./live-vehicle";
export { fleetxLoginResponseSchema } from "./login";

export type {
  FleetxDeviceAttributes,
  FleetxErrorResponse,
  FleetxLatestTripResponse,
  FleetxLiveFleetResponse,
  FleetxLiveFleetVehicle,
  FleetxLiveVehicleResponse,
  FleetxLoginResponse,
  FleetxRoutePoint,
  FleetxTripSummary,
} from "../types";
