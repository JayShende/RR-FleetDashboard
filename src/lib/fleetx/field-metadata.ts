/**
 * Traceability metadata for every Fleetx field displayed in the dashboard MVP.
 *
 * UI layers should use {@link FLEETX_FIELD_METADATA} for availability labels when
 * units or semantics are not formally verified by Fleetx documentation.
 *
 * @see context/api/fleetx-api.md — verified field definitions and known unknowns
 * @see context/app_main.md — Trip metrics and explicit limitations
 */

import { FLEETX_API_ENDPOINTS } from "./api-reference";

/** How confidently the UI can label a Fleetx value. */
export type FieldAvailability =
  | "verified"
  | "unit-unverified"
  | "semantics-unverified"
  | "restricted";

/** Metadata for one Fleetx response field exposed in the dashboard. */
export interface FleetxFieldMeta {
  /** JSON key or dot-path within the Fleetx response. */
  field: string;
  /** Operator-facing label. */
  label: string;
  /** Verified Fleetx endpoint(s) that return this field. */
  apiSources: readonly string[];
  /** Section anchor in context/api/fleetx-api.md. */
  apiReferenceSection: string;
  /** Whether formal units are verified by Fleetx documentation. */
  unitVerified: boolean;
  /** Short unit hint for UI when {@link unitVerified} is false. */
  unitHint?: string;
  /** Whether operational meaning is verified by Fleetx documentation. */
  semanticsVerified: boolean;
  /** UI availability classification. */
  availability: FieldAvailability;
  /** Optional note shown when value semantics or units are uncertain. */
  availabilityNote?: string;
}

const LIVE_FLEET = FLEETX_API_ENDPOINTS.liveFleet;
const LIVE_VEHICLE = FLEETX_API_ENDPOINTS.liveVehicle;
const LATEST_TRIP = FLEETX_API_ENDPOINTS.latestTrip;

/**
 * Canonical metadata for Fleetx fields shown in the MVP.
 * Every entry maps back to context/api/fleetx-api.md.
 */
export const FLEETX_FIELD_METADATA = {
  // --- Fleet overview aggregates (Realtime Fleet API) ---
  totalVehicles: {
    field: "totalVehicles",
    label: "Total vehicles",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  runningVehicles: {
    field: "runningVehicles",
    label: "Running",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  idleVehicles: {
    field: "idleVehicles",
    label: "Idle",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  parkedVehicles: {
    field: "parkedVehicles",
    label: "Parked",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  removedVehicles: {
    field: "removedVehicles",
    label: "Removed",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  inshopVehicles: {
    field: "inshopVehicles",
    label: "In shop",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  disconnectedVehicles: {
    field: "disconnectedVehicles",
    label: "Disconnected",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  unreachableVehicles: {
    field: "unreachableVehicles",
    label: "Unreachable",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  immobilisedVehicles: {
    field: "immobilisedVehicles",
    label: "Immobilised",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  nopowerVehicles: {
    field: "nopowerVehicles",
    label: "No power",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  standbyVehicles: {
    field: "standbyVehicles",
    label: "Standby",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  batteryDischargedVehicles: {
    field: "batteryDischargedVehicles",
    label: "Battery discharged",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  utilization: {
    field: "utilization",
    label: "Utilization",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: false,
    unitHint: "Fleetx-reported percentage",
    semanticsVerified: false,
    availability: "unit-unverified",
    availabilityNote: "Formal utilization definition not verified by Fleetx documentation.",
  },
  alarms: {
    field: "alarms",
    label: "Alarms",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  dtc: {
    field: "dtc",
    label: "DTC",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  fuelSensorDisconnected: {
    field: "fuelSensorDisconnected",
    label: "Fuel sensor disconnected",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  fuelSensorStuck: {
    field: "fuelSensorStuck",
    label: "Fuel sensor stuck",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  fuelSensorWorking: {
    field: "fuelSensorWorking",
    label: "Fuel sensor working",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  fuelSensorUncalibrated: {
    field: "fuelSensorUncalibrated",
    label: "Fuel sensor uncalibrated",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },

  // --- Vehicle identity and telemetry ---
  vehicleNumber: {
    field: "vehicleNumber",
    label: "Registration",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  vehicleName: {
    field: "vehicleName",
    label: "Vehicle name",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  vehicleMake: {
    field: "vehicleMake",
    label: "Make",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  vehicleModel: {
    field: "vehicleModel",
    label: "Model",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  vehicleYear: {
    field: "vehicleYear",
    label: "Year",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  vehicleTypeValue: {
    field: "vehicleTypeValue",
    label: "Vehicle type",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  fuelType: {
    field: "fuelType",
    label: "Fuel type",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  driverName: {
    field: "driverName",
    label: "Driver",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  speed: {
    field: "speed",
    label: "Speed",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: false,
    unitHint: "Fleetx-reported speed",
    semanticsVerified: true,
    availability: "unit-unverified",
    availabilityNote: "Speed unit not formally confirmed by Fleetx documentation.",
  },
  status: {
    field: "status",
    label: "Status",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: false,
    availability: "semantics-unverified",
    availabilityNote: "Status strings are open-ended; map unknown values to UNKNOWN in UI.",
  },
  currentStatus: {
    field: "currentStatus",
    label: "Current status",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: true,
    semanticsVerified: false,
    availability: "semantics-unverified",
    availabilityNote: "Status strings are open-ended; map unknown values to UNKNOWN in UI.",
  },
  latitude: {
    field: "latitude",
    label: "Latitude",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Address behavior",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Coordinates determine map placement; not address strings.",
  },
  longitude: {
    field: "longitude",
    label: "Longitude",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Address behavior",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Coordinates determine map placement; not address strings.",
  },
  address: {
    field: "address",
    label: "Address",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Address behavior",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Optional display metadata; may be absent despite valid coordinates.",
  },
  totalFuelConsumption: {
    field: "totalFuelConsumption",
    label: "Total fuel consumption",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Known unknowns",
    unitVerified: false,
    unitHint: "Fleetx-reported fuel",
    semanticsVerified: false,
    availability: "unit-unverified",
    availabilityNote: "Fuel units not formally verified by Fleetx documentation.",
  },
  totalOdometer: {
    field: "totalOdometer",
    label: "Total odometer",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Known unknowns",
    unitVerified: false,
    unitHint: "Fleetx-reported distance",
    semanticsVerified: true,
    availability: "unit-unverified",
    availabilityNote: "Distance units not formally verified by Fleetx documentation.",
  },
  mileage: {
    field: "mileage",
    label: "Mileage",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Known unknowns",
    unitVerified: false,
    unitHint: "Fleetx-reported mileage",
    semanticsVerified: false,
    availability: "unit-unverified",
    availabilityNote: "Mileage units and calculation not formally verified.",
  },
  currentKm: {
    field: "currentKm",
    label: "Current km",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "2. Realtime Fleet API",
    unitVerified: false,
    unitHint: "Fleetx-reported distance",
    semanticsVerified: false,
    availability: "unit-unverified",
  },
  lastUpdatedAt: {
    field: "lastUpdatedAt",
    label: "Last updated",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "3. Realtime By Vehicle API",
    unitVerified: false,
    unitHint: "Normalized timestamp",
    semanticsVerified: false,
    availability: "semantics-unverified",
    availabilityNote:
      "Fleet-wide timestamps are numbers; single-vehicle timestamps are strings. Normalize at API boundary.",
  },
  lastStatusTime: {
    field: "lastStatusTime",
    label: "Last status time",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE],
    apiReferenceSection: "3. Realtime By Vehicle API",
    unitVerified: false,
    unitHint: "Normalized timestamp",
    semanticsVerified: false,
    availability: "semantics-unverified",
    availabilityNote: "Timestamp unit and timezone not formally verified.",
  },
  lastAccOn: {
    field: "lastAccOn",
    label: "Last ACC on",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Known unknowns",
    unitVerified: false,
    unitHint: "Normalized timestamp",
    semanticsVerified: false,
    availability: "semantics-unverified",
  },
  durationEngineOn: {
    field: "durationEngineOn",
    label: "Engine-on duration",
    apiSources: [LIVE_FLEET, LIVE_VEHICLE, LATEST_TRIP],
    apiReferenceSection: "Known unknowns",
    unitVerified: false,
    unitHint: "Fleetx-reported duration",
    semanticsVerified: false,
    availability: "unit-unverified",
  },
  vehicleEta: {
    field: "eta",
    label: "Vehicle ETA (restricted)",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "Known unknowns",
    unitVerified: false,
    semanticsVerified: false,
    availability: "restricted",
    availabilityNote:
      "Present on live vehicles but must not be shown as destination ETA; out of MVP scope.",
  },
  vehicleDistance: {
    field: "distance",
    label: "Vehicle distance (restricted)",
    apiSources: [LIVE_FLEET],
    apiReferenceSection: "Known unknowns",
    unitVerified: false,
    semanticsVerified: false,
    availability: "restricted",
    availabilityNote:
      "Present on live vehicles but must not be shown as remaining distance; out of MVP scope.",
  },

  // --- Latest trip summary ---
  tripId: {
    field: "trip.tripId",
    label: "Trip ID",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  sDate: {
    field: "trip.sDate",
    label: "Trip start time",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported datetime string",
    semanticsVerified: true,
    availability: "unit-unverified",
  },
  eDate: {
    field: "trip.eDate",
    label: "Trip latest/end time",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported datetime string",
    semanticsVerified: true,
    availability: "unit-unverified",
    availabilityNote: "Latest/end time, not a planned arrival ETA. Omitted while a trip is still in progress.",
  },
  sAddress: {
    field: "trip.sAddress",
    label: "Trip start address",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Display metadata; trip start marker uses sLat/sLon.",
  },
  eAddress: {
    field: "trip.eAddress",
    label: "Trip end address",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Display metadata; trip end marker uses eLat/eLon, not a planned destination. Omitted while a trip is still in progress.",
  },
  sLat: {
    field: "trip.sLat",
    label: "Trip start latitude",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  sLon: {
    field: "trip.sLon",
    label: "Trip start longitude",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  eLat: {
    field: "trip.eLat",
    label: "Trip end latitude",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Latest/end coordinate; do not label as planned destination.",
  },
  eLon: {
    field: "trip.eLon",
    label: "Trip end longitude",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Latest/end coordinate; do not label as planned destination.",
  },
  sOdo: {
    field: "trip.sOdo",
    label: "Start odometer",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported odometer",
    semanticsVerified: true,
    availability: "unit-unverified",
  },
  eOdo: {
    field: "trip.eOdo",
    label: "End odometer",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported odometer",
    semanticsVerified: true,
    availability: "unit-unverified",
  },
  sFuel: {
    field: "trip.sFuel",
    label: "Start fuel",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported fuel",
    semanticsVerified: true,
    availability: "unit-unverified",
  },
  eFuel: {
    field: "trip.eFuel",
    label: "End fuel",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported fuel",
    semanticsVerified: true,
    availability: "unit-unverified",
  },
  tOdo: {
    field: "trip.tOdo",
    label: "Trip distance",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported trip distance",
    semanticsVerified: true,
    availability: "unit-unverified",
    availabilityNote: "Display as reported trip distance; do not recalculate independently.",
  },
  tFuel: {
    field: "trip.tFuel",
    label: "Trip fuel",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported trip fuel",
    semanticsVerified: true,
    availability: "unit-unverified",
    availabilityNote: "Display as reported trip fuel; do not recalculate independently.",
  },
  tripMileage: {
    field: "trip.mileage",
    label: "Trip mileage",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported mileage",
    semanticsVerified: false,
    availability: "unit-unverified",
  },
  tripDuration: {
    field: "trip.duration",
    label: "Trip duration",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported duration",
    semanticsVerified: false,
    availability: "unit-unverified",
  },
  tripAlarm: {
    field: "trip.alarm",
    label: "Trip alarms",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: false,
    availability: "semantics-unverified",
    availabilityNote: "Fleetx-reported alarm count for this trip.",
  },
  tripDtc: {
    field: "trip.dtc",
    label: "Trip DTC",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
  },
  tripScore: {
    field: "trip.score",
    label: "Trip score",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported score",
    semanticsVerified: false,
    availability: "unit-unverified",
    availabilityNote: "Score units and calculation not formally verified.",
  },
  tripStatus: {
    field: "trip.status",
    label: "Trip status flag (restricted)",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "Known unknowns",
    unitVerified: true,
    semanticsVerified: false,
    availability: "restricted",
    availabilityNote: "Do not infer active/completed trip labels from this boolean alone.",
  },
  haltTrip: {
    field: "trip.haltTrip",
    label: "Halt trip flag (restricted)",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "Known unknowns",
    unitVerified: true,
    semanticsVerified: false,
    availability: "restricted",
    availabilityNote: "Do not infer active/completed trip labels from this boolean alone.",
  },

  // --- Route points ---
  routeTimeStamp: {
    field: "routes[].timeStamp",
    label: "Route point time",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Fleetx-reported datetime string",
    semanticsVerified: true,
    availability: "unit-unverified",
  },
  routeServerTime: {
    field: "routes[].serverTime",
    label: "Route server time",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: false,
    unitHint: "Epoch milliseconds (observed)",
    semanticsVerified: false,
    availability: "semantics-unverified",
    availabilityNote: "Use for timeAfter incremental polling after normalization.",
  },
  routeType: {
    field: "routes[].type",
    label: "Route point type",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: false,
    availability: "semantics-unverified",
    availabilityNote: "Observed values include GPS and ALARM; list is not exhaustive.",
  },

  // --- Live data from latest trip ---
  liveDataLatitude: {
    field: "liveData.latitude",
    label: "Current latitude",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Separate current live marker; coordinates determine placement.",
  },
  liveDataLongitude: {
    field: "liveData.longitude",
    label: "Current longitude",
    apiSources: [LATEST_TRIP],
    apiReferenceSection: "4. Latest Trip API",
    unitVerified: true,
    semanticsVerified: true,
    availability: "verified",
    availabilityNote: "Separate current live marker; coordinates determine placement.",
  },
} as const satisfies Record<string, FleetxFieldMeta>;

export type FleetxFieldKey = keyof typeof FLEETX_FIELD_METADATA;

/** Flat list of all traceable Fleetx field metadata entries. */
export const FLEETX_FIELD_METADATA_LIST: readonly FleetxFieldMeta[] =
  Object.values(FLEETX_FIELD_METADATA);

/**
 * Returns UI availability label text for a Fleetx field when units or semantics
 * are not fully verified.
 */
export function getFieldAvailabilityLabel(meta: FleetxFieldMeta): string | null {
  if (meta.availability === "verified") {
    return null;
  }

  if (meta.availability === "restricted") {
    return meta.availabilityNote ?? "Restricted — out of MVP scope.";
  }

  if (!meta.unitVerified && !meta.semanticsVerified) {
    return meta.availabilityNote ?? "Reported by Fleetx; units and meaning unverified.";
  }

  if (!meta.unitVerified) {
    return meta.availabilityNote ?? "Reported by Fleetx; units unverified.";
  }

  return meta.availabilityNote ?? "Reported by Fleetx; meaning unverified.";
}

/** Fields whose units or semantics are not fully verified and need UI availability labels. */
export function getUnverifiedFieldMetadata(): FleetxFieldMeta[] {
  return FLEETX_FIELD_METADATA_LIST.filter(
    (meta) => meta.availability !== "verified",
  );
}
