/**
 * Fleetx integration scope lock and API traceability (Module 00).
 *
 * @see context/api/fleetx-api.md
 * @see context/app_main.md
 * @see context/implementation_modules.md
 */

export {
  FLEETX_API_REFERENCE,
  FLEETX_API_REFERENCE_PATH,
  FLEETX_API_ENDPOINTS,
} from "./api-reference";

export {
  FLEETX_FIELD_METADATA,
  FLEETX_FIELD_METADATA_LIST,
  getFieldAvailabilityLabel,
  getUnverifiedFieldMetadata,
  type FieldAvailability,
  type FleetxFieldKey,
  type FleetxFieldMeta,
} from "./field-metadata";

export {
  getLocationLabel,
  getMapCoordinates,
  hasValidCoordinates,
  type FleetxCoordinates,
  type FleetxLocation,
  type MapCoordinates,
} from "./location";

export {
  normalizeLocation,
  type PublicLocation,
} from "./normalize/location";

export {
  normalizeVehicleStatus,
  VEHICLE_STATUS_CATEGORIES,
  type VehicleStatusCategory,
} from "./normalize/status";

export {
  normalizeTimestamp,
  type SupportedFleetxTimestamp,
} from "./normalize/timestamps";

export {
  isOutOfScopeFeature,
  OUT_OF_SCOPE_REQUIREMENTS,
  RESTRICTED_FLEETX_FIELDS,
  type OutOfScopeRequirement,
} from "./scope";

export {
  fleetxDeviceAttributesSchema,
  fleetxErrorSchema,
  fleetxLatestTripResponseSchema,
  fleetxLiveFleetResponseSchema,
  fleetxLiveFleetVehicleSchema,
  fleetxLiveVehicleResponseSchema,
  fleetxLoginResponseSchema,
  fleetxRoutePointSchema,
  fleetxTripSummarySchema,
} from "./schemas";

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
} from "./types";

export {
  toFleetSnapshotViewModel,
  toFleetVehicleViewModel,
  toLatestTripViewModel,
  type FleetSnapshotViewModel,
  type FleetVehicleViewModel,
  type LatestTripSummaryViewModel,
  type LatestTripViewModel,
  type PublicDeviceAttributes,
  type RoutePointViewModel,
} from "./view-models";
