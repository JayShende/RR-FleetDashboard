import { requireSession } from "@/lib/auth/require-session";
import { parseVehicleNumberParam } from "@/lib/api/fleet-params";
import { apiError, apiSuccess, mapApplicationError } from "@/lib/api/responses";
import { getRealtimeVehicle } from "@/lib/fleetx/client";
import { toFleetVehicleViewModel } from "@/lib/fleetx/view-models";

export const dynamic = "force-dynamic";

type VehicleRouteContext = {
  params: Promise<{ vehicleNumber: string }>;
};

export async function GET(
  _request: Request,
  context: VehicleRouteContext,
) {
  try {
    await requireSession();

    const { vehicleNumber } = await context.params;
    const normalizedVehicleNumber = parseVehicleNumberParam(vehicleNumber);

    if (!normalizedVehicleNumber) {
      return apiError(
        "INVALID_REQUEST",
        "vehicleNumber is required.",
        400,
      );
    }

    const vehicle = await getRealtimeVehicle(normalizedVehicleNumber);

    return apiSuccess(toFleetVehicleViewModel(vehicle));
  } catch (error) {
    return mapApplicationError(error);
  }
}
