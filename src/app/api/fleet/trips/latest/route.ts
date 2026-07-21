import { requireSession } from "@/lib/auth/require-session";
import { parseLatestTripQuery } from "@/lib/api/fleet-params";
import { apiError, apiSuccess, mapApplicationError } from "@/lib/api/responses";
import { fetchLatestTripView } from "@/lib/fleetx/latest-trip-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireSession();

    const query = parseLatestTripQuery(new URL(request.url).searchParams);

    if (!query.ok) {
      return apiError("INVALID_REQUEST", query.message, 400);
    }

    const latestTrip = await fetchLatestTripView(
      query.vehicleId,
      query.timeAfter,
    );

    return apiSuccess(latestTrip);
  } catch (error) {
    return mapApplicationError(error);
  }
}
