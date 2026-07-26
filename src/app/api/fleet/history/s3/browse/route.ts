import { requireSession } from "@/lib/auth/require-session";
import { apiError, apiSuccess, mapApplicationError } from "@/lib/api/responses";
import { FleetHistoryS3ConfigError } from "@/lib/fleet-history/s3-config";
import { browseFleetHistoryS3Prefix } from "@/lib/fleet-history/s3-storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireSession();

    const prefix = new URL(request.url).searchParams.get("prefix") ?? undefined;

    return apiSuccess(await browseFleetHistoryS3Prefix(prefix ?? undefined));
  } catch (error) {
    if (error instanceof FleetHistoryS3ConfigError) {
      return apiError("S3_NOT_CONFIGURED", error.message, 503);
    }

    return mapApplicationError(error);
  }
}
