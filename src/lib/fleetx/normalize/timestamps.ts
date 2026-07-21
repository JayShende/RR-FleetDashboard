export type SupportedFleetxTimestamp = number | string | null | undefined;

const FLEETX_DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?$/;

/**
 * Converts Fleetx's observed epoch and date-time representations to an ISO
 * string. Date-time strings without an offset are treated consistently as UTC
 * because Fleetx does not provide a verified offset with those values.
 */
export function normalizeTimestamp(
  value: SupportedFleetxTimestamp,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  let timestamp: number;

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return null;
    }

    // Fleetx currently returns milliseconds. Supporting epoch seconds here
    // keeps the boundary safe if another endpoint uses the common alternative.
    timestamp = Math.abs(value) < 100_000_000_000 ? value * 1_000 : value;
  } else {
    const input = value.trim();
    if (!input) {
      return null;
    }

    const fleetxDateTime = FLEETX_DATE_TIME.exec(input);
    const normalizedInput = fleetxDateTime
      ? `${fleetxDateTime[1]}-${fleetxDateTime[2]}-${fleetxDateTime[3]}T${fleetxDateTime[4]}:${fleetxDateTime[5]}:${fleetxDateTime[6]}${fleetxDateTime[7] ?? ""}Z`
      : input;

    timestamp = Date.parse(normalizedInput);
  }

  if (!Number.isFinite(timestamp)) {
    return null;
  }

  try {
    return new Date(timestamp).toISOString();
  } catch {
    return null;
  }
}
