import type { FleetSnapshotViewModel } from "@/lib/fleetx/view-models";

export const FLEET_LIVE_KEY = "/api/fleet/live" as const;

export class FleetLiveFetchError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "FleetLiveFetchError";
  }
}

export async function fetchFleetLive(): Promise<FleetSnapshotViewModel> {
  const response = await fetch(FLEET_LIVE_KEY, {
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | { data: FleetSnapshotViewModel }
    | { error: { code: string; message: string } }
    | null;

  if (!response.ok) {
    throw new FleetLiveFetchError(
      body && "error" in body
        ? body.error.message
        : "Failed to load fleet data.",
      body && "error" in body ? body.error.code : undefined,
    );
  }

  if (!body || !("data" in body)) {
    throw new FleetLiveFetchError("Fleet response was missing data.");
  }

  return body.data;
}
