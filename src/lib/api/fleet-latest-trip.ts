import type { LatestTripViewModel } from "@/lib/fleetx/view-models";

export class FleetLatestTripFetchError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "FleetLatestTripFetchError";
  }
}

/** Builds the protected latest-trip endpoint for one vehicle poll. */
export function buildLatestTripApiPath(
  vehicleId: number,
  timeAfter?: number,
): string {
  const params = new URLSearchParams({
    vehicleId: String(vehicleId),
  });

  if (timeAfter !== undefined) {
    params.set("timeAfter", String(timeAfter));
  }

  return `/api/fleet/trips/latest?${params.toString()}`;
}

/** Loads one full or incremental latest-trip response from the application API. */
export async function fetchLatestTrip(
  vehicleId: number,
  timeAfter?: number,
  signal?: AbortSignal,
): Promise<LatestTripViewModel> {
  const response = await fetch(buildLatestTripApiPath(vehicleId, timeAfter), {
    cache: "no-store",
    signal,
  });

  const body = (await response.json().catch(() => null)) as
    | { data: LatestTripViewModel }
    | { error: { code: string; message: string } }
    | null;

  if (!response.ok) {
    throw new FleetLatestTripFetchError(
      body && "error" in body
        ? body.error.message
        : "Failed to load latest trip.",
      body && "error" in body ? body.error.code : undefined,
    );
  }

  if (!body || !("data" in body)) {
    throw new FleetLatestTripFetchError("Latest-trip response was missing data.");
  }

  return body.data;
}
