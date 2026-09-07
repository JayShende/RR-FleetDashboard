/**
 * Locked MVP scope guardrails derived from product and API references.
 *
 * @see context/app_main.md — Explicit limitations and out-of-scope features
 * @see context/api/fleetx-api.md — Verified API behavior; do not invent missing semantics
 * @see context/implementation_modules.md — Section 2 scope guardrails
 */

/** Features that must not appear in UI, APIs, or implementation work for the MVP. */
export const OUT_OF_SCOPE_REQUIREMENTS = [
  "planned destination",
  "planned route",
  "remaining distance",
  "destination ETA",
  "route deviation",
  "fleetx api historical trip retention beyond latest trip",
  "multi-month trip reports",
  "derived average speed",
  "independently calculated route distance",
  "independently calculated GPS polyline distance",
  "independently calculated fuel usage",
  "active/completed trip labels inferred from trip.status",
  "active/completed trip labels inferred from haltTrip",
  "alerts workflow",
  "geofences",
  "maintenance workflows",
  "driver scorecards",
  "telemetry collection outside scheduled fleet history capture",
  "client-side Fleetx credentials or bearer tokens",
] as const;

export type OutOfScopeRequirement = (typeof OUT_OF_SCOPE_REQUIREMENTS)[number];

/** Fleetx fields that exist in responses but must not drive out-of-scope UI behavior. */
export const RESTRICTED_FLEETX_FIELDS = {
  /** Reported on live vehicles; not a verified destination ETA. */
  eta: "vehicle.eta",
  /** Reported on live vehicles; not verified remaining distance. */
  distance: "vehicle.distance",
  /** Latest/end coordinates; display as trip end, never as planned destination. */
  tripEndCoordinates: "trip.eLat / trip.eLon",
  /** Boolean trip flag; do not infer active/completed labels from this alone. */
  tripStatus: "trip.status",
  /** Boolean halt flag; do not infer active/completed labels from this alone. */
  haltTrip: "trip.haltTrip",
} as const;

/**
 * Returns true when a feature description matches a locked out-of-scope requirement.
 * Use during reviews to prevent unsupported Fleetx assumptions from entering the app.
 */
export function isOutOfScopeFeature(description: string): boolean {
  const normalized = description.trim().toLowerCase();

  return OUT_OF_SCOPE_REQUIREMENTS.some((requirement) =>
    normalized.includes(requirement.toLowerCase()),
  );
}
