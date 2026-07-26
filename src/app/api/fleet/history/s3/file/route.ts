import { requireSession } from "@/lib/auth/require-session";
import { apiError, apiSuccess, mapApplicationError } from "@/lib/api/responses";
import { FleetHistoryS3ConfigError } from "@/lib/fleet-history/s3-config";
import { getFleetHistoryS3File } from "@/lib/fleet-history/s3-storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireSession();

    const key = new URL(request.url).searchParams.get("key")?.trim();

    if (!key) {
      return apiError("INVALID_REQUEST", "An S3 object key is required.", 400);
    }

    return apiSuccess(await getFleetHistoryS3File(key));
  } catch (error) {
    if (error instanceof FleetHistoryS3ConfigError) {
      return apiError("S3_NOT_CONFIGURED", error.message, 503);
    }

    return mapApplicationError(error);
  }
}
