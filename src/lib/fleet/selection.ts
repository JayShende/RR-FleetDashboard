import type {
  FleetSnapshotViewModel,
  FleetVehicleViewModel,
} from "@/lib/fleetx/view-models";

export type VehicleSelectionState =
  | { kind: "pending" }
  | { kind: "found"; vehicle: FleetVehicleViewModel }
  | { kind: "not-in-snapshot" };

export class FleetVehicleFetchError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "FleetVehicleFetchError";
  }
}

/** Validates a route vehicleId as a positive Fleetx integer ID. */
export function parseRouteVehicleId(value: string | undefined): number | null {
  const trimmed = value?.trim() ?? "";

  if (trimmed.length === 0) {
    return null;
  }

  const vehicleId = Number(trimmed);

  if (!Number.isSafeInteger(vehicleId) || vehicleId <= 0) {
    return null;
  }

  return vehicleId;
}

/** Trims a registration number before focused Fleetx lookup. */
export function normalizeVehicleNumberForLookup(
  vehicleNumber: string,
): string | null {
  const trimmed = vehicleNumber.trim();

  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Builds the application by-number endpoint path.
 * Registration values are trimmed and URL-encoded before lookup.
 */
export function buildVehicleRefreshApiPath(vehicleNumber: string): string | null {
  const normalizedVehicleNumber = normalizeVehicleNumberForLookup(vehicleNumber);

  if (!normalizedVehicleNumber) {
    return null;
  }

  return `/api/fleet/vehicles/${encodeURIComponent(normalizedVehicleNumber)}`;
}

/** Resolves one truck from the shared fleet snapshot using its numeric vehicleId. */
export function resolveVehicleFromSnapshot(
  snapshot: FleetSnapshotViewModel | undefined,
  vehicleId: number,
): VehicleSelectionState {
  if (!snapshot) {
    return { kind: "pending" };
  }

  const vehicle = snapshot.vehicles.find(
    (candidate) => candidate.vehicleId === vehicleId,
  );

  if (!vehicle) {
    return { kind: "not-in-snapshot" };
  }

  return { kind: "found", vehicle };
}

/** Loads one truck through the protected by-number endpoint. */
export async function fetchFocusedVehicle(
  vehicleNumber: string,
): Promise<FleetVehicleViewModel> {
  const apiPath = buildVehicleRefreshApiPath(vehicleNumber);

  if (!apiPath) {
    throw new FleetVehicleFetchError("vehicleNumber is required.");
  }

  const response = await fetch(apiPath, {
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | { data: FleetVehicleViewModel }
    | { error: { code: string; message: string } }
    | null;

  if (!response.ok) {
    throw new FleetVehicleFetchError(
      body && "error" in body
        ? body.error.message
        : "Failed to load truck data.",
      body && "error" in body ? body.error.code : undefined,
    );
  }

  if (!body || !("data" in body)) {
    throw new FleetVehicleFetchError("Truck response was missing data.");
  }

  return body.data;
}
