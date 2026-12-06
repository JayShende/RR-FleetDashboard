import type { FleetHistoryS3RangeResult } from "@/lib/fleet-history/fleet-history-range-result";
import type {
  FleetHistoryS3BrowseResult,
  FleetHistoryS3FileResult,
} from "@/lib/fleet-history/s3-storage";

export const FLEET_HISTORY_S3_BROWSE_KEY = "/api/fleet/history/s3/browse" as const;
export const FLEET_HISTORY_S3_FILE_KEY = "/api/fleet/history/s3/file" as const;
export const FLEET_HISTORY_S3_RANGE_KEY = "/api/fleet/history/s3/range" as const;

export class FleetHistoryS3FetchError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "FleetHistoryS3FetchError";
  }
}

async function readApiResponse<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => null)) as
    | { data: T }
    | { error: { code: string; message: string } }
    | null;

  if (!response.ok) {
    throw new FleetHistoryS3FetchError(
      body && "error" in body
        ? body.error.message
        : "Failed to load fleet history files from S3.",
      body && "error" in body ? body.error.code : undefined,
    );
  }

  if (!body || !("data" in body)) {
    throw new FleetHistoryS3FetchError("S3 response was missing data.");
  }

  return body.data;
}

export async function fetchFleetHistoryS3Browse(
  prefix?: string,
  query?: string,
): Promise<FleetHistoryS3BrowseResult> {
  const url = new URL(FLEET_HISTORY_S3_BROWSE_KEY, window.location.origin);

  if (prefix) {
    url.searchParams.set("prefix", prefix);
  }

  const trimmedQuery = query?.trim();

  if (trimmedQuery) {
    url.searchParams.set("q", trimmedQuery);
  }

  const response = await fetch(url, { cache: "no-store" });
  return readApiResponse<FleetHistoryS3BrowseResult>(response);
}

export async function fetchFleetHistoryS3Range(
  vehicle: string,
  from: string,
  to: string,
): Promise<FleetHistoryS3RangeResult> {
  const url = new URL(FLEET_HISTORY_S3_RANGE_KEY, window.location.origin);
  url.searchParams.set("vehicle", vehicle.trim());
  url.searchParams.set("from", from.trim());
  url.searchParams.set("to", to.trim());

  const response = await fetch(url, { cache: "no-store" });
  return readApiResponse<FleetHistoryS3RangeResult>(response);
}

export async function fetchFleetHistoryS3File(
  key: string,
): Promise<FleetHistoryS3FileResult> {
  const url = new URL(FLEET_HISTORY_S3_FILE_KEY, window.location.origin);
  url.searchParams.set("key", key);

  const response = await fetch(url, { cache: "no-store" });
  return readApiResponse<FleetHistoryS3FileResult>(response);
}
