/** Age after which vehicle telemetry is treated as stale for filtering. */
export const TELEMETRY_STALE_THRESHOLD_MS = 15 * 60 * 1000;

export const TELEMETRY_FRESHNESS_VALUES = [
  "FRESH",
  "STALE",
  "UNAVAILABLE",
] as const;

export type TelemetryFreshness = (typeof TELEMETRY_FRESHNESS_VALUES)[number];

/** Classifies a vehicle's last telemetry update for operator filters. */
export function classifyTelemetryFreshness(
  lastUpdatedAt: string | null | undefined,
  nowMs: number = Date.now(),
): TelemetryFreshness {
  if (!lastUpdatedAt) {
    return "UNAVAILABLE";
  }

  const timestamp = Date.parse(lastUpdatedAt);

  if (!Number.isFinite(timestamp)) {
    return "UNAVAILABLE";
  }

  const ageMs = nowMs - timestamp;

  if (ageMs <= TELEMETRY_STALE_THRESHOLD_MS) {
    return "FRESH";
  }

  return "STALE";
}

/** Operator-facing label for telemetry freshness filters. */
export function formatTelemetryFreshness(
  freshness: TelemetryFreshness,
): string {
  switch (freshness) {
    case "FRESH":
      return "Fresh";
    case "STALE":
      return "Stale";
    case "UNAVAILABLE":
      return "Unavailable";
  }
}
