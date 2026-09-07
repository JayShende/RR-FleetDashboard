export const UNAVAILABLE_METRIC_LABEL = "Unavailable";

/** Returns true when a Fleetx-reported numeric counter is safe to display. */
export function isAvailableMetric(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Formats a fleet counter, preserving legitimate zeroes from Fleetx. */
export function formatFleetCount(value: number | null | undefined): string {
  if (!isAvailableMetric(value)) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return value.toLocaleString("en-IN");
}

/** Formats an odometer reading with two decimal places and a km unit. */
export function formatOdometerKm(value: number | null | undefined): string {
  if (!isAvailableMetric(value)) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return `${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} km`;
}

/** Formats utilization as reported by Fleetx without inventing units. */
export function formatUtilization(value: number | null | undefined): string {
  if (!isAvailableMetric(value)) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return `${value.toLocaleString("en-IN")}%`;
}

/** Formats a client-side refresh timestamp for operators. */
export function formatRefreshTime(timestampMs: number | null | undefined): string {
  if (!isAvailableMetric(timestampMs)) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(timestampMs));
}
