import { isAvailableMetric } from "@/lib/display/metrics";

/**
 * Kilometers on the current latest trip from live total odometer minus trip start.
 * Returns null when either reading is unusable or the difference is negative.
 */
export function getCurrentTripOdometer(
  totalOdometer: number | null | undefined,
  startOdometer: number | null | undefined,
): number | null {
  if (!isAvailableMetric(totalOdometer) || !isAvailableMetric(startOdometer)) {
    return null;
  }

  const kilometers = totalOdometer - startOdometer;

  if (!Number.isFinite(kilometers) || kilometers < 0) {
    return null;
  }

  return kilometers;
}
