import { requireSession } from "@/lib/auth/require-session";
import { apiError, apiSuccess, mapApplicationError } from "@/lib/api/responses";
import { parseIstDateTimeLocal } from "@/lib/fleet-history/ist-datetime";
import { FleetHistoryS3ConfigError } from "@/lib/fleet-history/s3-config";
import { fetchFleetHistoryS3Range } from "@/lib/fleet-history/fleet-history-range-fetch.server";
import { FleetHistoryS3RangeError } from "@/lib/fleet-history/fleet-history-range-result";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireSession();

    const url = new URL(request.url);
    const vehicle = url.searchParams.get("vehicle")?.trim() ?? "";
    const fromValue = url.searchParams.get("from")?.trim() ?? "";
    const toValue = url.searchParams.get("to")?.trim() ?? "";

    if (!vehicle) {
      return apiError("INVALID_VEHICLE", "A vehicle registration number is required.", 400);
    }

    const fromMs = parseIstDateTimeLocal(fromValue);
    const toMs = parseIstDateTimeLocal(toValue);

    if (fromMs === null || toMs === null) {
      return apiError(
        "INVALID_RANGE",
        "Use IST datetime values in YYYY-MM-DDTHH:mm format for start and end.",
        400,
      );
    }

    return apiSuccess(
      await fetchFleetHistoryS3Range(vehicle, fromMs, toMs),
    );
  } catch (error) {
    if (error instanceof FleetHistoryS3ConfigError) {
      return apiError("S3_NOT_CONFIGURED", error.message, 503);
    }

    if (error instanceof FleetHistoryS3RangeError) {
      const status = error.code === "NO_DATA" ? 404 : 400;
      return apiError(error.code, error.message, status);
    }

    return mapApplicationError(error);
  }
}