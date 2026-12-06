import { parseIstDateTimeLocal } from "./ist-datetime";

export const HISTORY_RANGE_QUERY_PARAM_VEHICLE = "vehicle";
export const HISTORY_RANGE_QUERY_PARAM_FROM = "from";
export const HISTORY_RANGE_QUERY_PARAM_TO = "to";

export interface HistoryRangeQueryParams {
  vehicle: string;
  from: string;
  to: string;
}

export type ParseHistoryRangeQuerySearchParamsResult =
  | { kind: "absent" }
  | { kind: "ready"; params: HistoryRangeQueryParams }
  | {
      kind: "invalid";
      message: string;
      partial: Partial<HistoryRangeQueryParams>;
    };

function readTrimmed(searchParams: Pick<URLSearchParams, "get">, key: string): string {
  return searchParams.get(key)?.trim() ?? "";
}

function hasAnyHistoryRangeQueryParam(searchParams: Pick<URLSearchParams, "get">): boolean {
  return (
    readTrimmed(searchParams, HISTORY_RANGE_QUERY_PARAM_VEHICLE).length > 0 ||
    readTrimmed(searchParams, HISTORY_RANGE_QUERY_PARAM_FROM).length > 0 ||
    readTrimmed(searchParams, HISTORY_RANGE_QUERY_PARAM_TO).length > 0
  );
}

/** Reads and validates deep-link query params for the fleet history range page. */
export function parseHistoryRangeQuerySearchParams(
  searchParams: Pick<URLSearchParams, "get">,
): ParseHistoryRangeQuerySearchParamsResult {
  const vehicle = readTrimmed(searchParams, HISTORY_RANGE_QUERY_PARAM_VEHICLE);
  const from = readTrimmed(searchParams, HISTORY_RANGE_QUERY_PARAM_FROM);
  const to = readTrimmed(searchParams, HISTORY_RANGE_QUERY_PARAM_TO);

  if (!hasAnyHistoryRangeQueryParam(searchParams)) {
    return { kind: "absent" };
  }

  const partial: Partial<HistoryRangeQueryParams> = {};

  if (vehicle) {
    partial.vehicle = vehicle;
  }

  if (from) {
    partial.from = from;
  }

  if (to) {
    partial.to = to;
  }

  if (!vehicle || !from || !to) {
    return {
      kind: "invalid",
      message:
        "Link is incomplete. Use vehicle, from, and to in the URL (IST times as YYYY-MM-DDTHH:mm).",
      partial,
    };
  }

  const fromMs = parseIstDateTimeLocal(from);
  const toMs = parseIstDateTimeLocal(to);

  if (fromMs === null || toMs === null) {
    return {
      kind: "invalid",
      message:
        "Link timestamps are invalid. Use IST values in YYYY-MM-DDTHH:mm for from and to.",
      partial,
    };
  }

  if (toMs < fromMs) {
    return {
      kind: "invalid",
      message: "Link time range is invalid: to must be the same as or after from.",
      partial,
    };
  }

  return {
    kind: "ready",
    params: { vehicle, from, to },
  };
}

/** Builds search params for a shareable history range query URL. */
export function buildHistoryRangeQuerySearchParams(
  params: HistoryRangeQueryParams,
): URLSearchParams {
  const search = new URLSearchParams();
  search.set(HISTORY_RANGE_QUERY_PARAM_VEHICLE, params.vehicle.trim());
  search.set(HISTORY_RANGE_QUERY_PARAM_FROM, params.from.trim());
  search.set(HISTORY_RANGE_QUERY_PARAM_TO, params.to.trim());
  return search;
}