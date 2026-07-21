export type ParsedLatestTripQuery =
  | { ok: true; vehicleId: number; timeAfter?: number }
  | { ok: false; message: string };

export function parseVehicleNumberParam(
  value: string | undefined,
): string | null {
  const trimmed = value?.trim() ?? "";

  return trimmed.length > 0 ? trimmed : null;
}

export function parseLatestTripQuery(
  searchParams: URLSearchParams,
): ParsedLatestTripQuery {
  const vehicleIdParam = searchParams.get("vehicleId");

  if (vehicleIdParam === null || vehicleIdParam.trim().length === 0) {
    return {
      ok: false,
      message: "vehicleId is required.",
    };
  }

  const vehicleId = Number(vehicleIdParam);

  if (!Number.isSafeInteger(vehicleId) || vehicleId <= 0) {
    return {
      ok: false,
      message: "vehicleId must be a positive integer.",
    };
  }

  const timeAfterParam = searchParams.get("timeAfter");

  if (timeAfterParam === null) {
    return { ok: true, vehicleId };
  }

  if (timeAfterParam.trim().length === 0) {
    return {
      ok: false,
      message: "timeAfter must be a non-negative integer when provided.",
    };
  }

  const timeAfter = Number(timeAfterParam);

  if (!Number.isSafeInteger(timeAfter) || timeAfter < 0) {
    return {
      ok: false,
      message: "timeAfter must be a non-negative integer.",
    };
  }

  return { ok: true, vehicleId, timeAfter };
}
