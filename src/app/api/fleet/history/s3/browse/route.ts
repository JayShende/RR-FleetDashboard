import { requireSession } from "@/lib/auth/require-session";
import { apiError, apiSuccess, mapApplicationError } from "@/lib/api/responses";
import { FleetHistoryS3ConfigError } from "@/lib/fleet-history/s3-config";
import {
  MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH,
  normalizeFleetHistorySearchQuery,
} from "@/lib/fleet-history/s3-search";
import {
  browseFleetHistoryS3Prefix,
  searchFleetHistoryS3Prefix,
} from "@/lib/fleet-history/s3-storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireSession();

    const url = new URL(request.url);
    const prefix = url.searchParams.get("prefix") ?? undefined;
    const query = url.searchParams.get("q")?.trim() ?? "";

    if (query.length > 0) {
      if (
        normalizeFleetHistorySearchQuery(query).length <
        MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH
      ) {
        return apiError(
          "INVALID_SEARCH",
          "Enter at least 2 characters to search vehicle files.",
          400,
        );
      }

      return apiSuccess(await searchFleetHistoryS3Prefix(prefix, query));
    }

    return apiSuccess(await browseFleetHistoryS3Prefix(prefix));
  } catch (error) {
    if (error instanceof FleetHistoryS3ConfigError) {
      return apiError("S3_NOT_CONFIGURED", error.message, 503);
    }

    return mapApplicationError(error);
  }
}
