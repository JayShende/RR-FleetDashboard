import type { VehicleStatusCategory } from "@/lib/fleetx/normalize/status";

import { isAvailableMetric, UNAVAILABLE_METRIC_LABEL } from "./metrics";

/** Formats a normalized status category for operator-facing labels. */
export function formatStatusCategory(
  category: VehicleStatusCategory,
): string {
  const words = category.split("_").map((word) => word.toLowerCase());
  words[0] = words[0]!.charAt(0).toUpperCase() + words[0]!.slice(1);
  return words.join(" ");
}

/** Formats Fleetx-reported speed without inventing units. */
export function formatReportedSpeed(speed: number | null | undefined): string {
  if (!isAvailableMetric(speed)) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return speed.toLocaleString("en-IN");
}

/** Formats a Fleetx-reported duration without inventing units. */
export function formatReportedDuration(
  duration: number | null | undefined,
): string | null {
  if (!isAvailableMetric(duration)) {
    return null;
  }

  return duration.toLocaleString("en-IN");
}

/** Formats a Fleetx telemetry timestamp for display. */
export function formatTelemetryTimestamp(
  isoTimestamp: string | null | undefined,
): string {
  if (!isoTimestamp) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  const timestamp = Date.parse(isoTimestamp);

  if (!Number.isFinite(timestamp)) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(timestamp));
}
