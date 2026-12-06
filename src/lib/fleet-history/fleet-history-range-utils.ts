import { parseIstDateTimeLocal } from "./ist-datetime";
import {
  getIstDateParts,
  sanitizeVehicleNumberForFilename,
  type IstDateParts,
} from "./paths";
import {
  normalizeFleetHistoryS3Prefix,
  type FleetHistoryS3Config,
} from "./s3-config";
import type { FleetHistorySnapshot } from "./types";

const IST_DAY_MS = 24 * 60 * 60 * 1000;

/** Lists each IST calendar day whose 24h window intersects [fromMs, toMs]. */
export function listIstCalendarDaysOverlappingRange(
  fromMs: number,
  toMs: number,
): IstDateParts[] {
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || toMs < fromMs) {
    return [];
  }

  const startDayFolder = getIstDateParts(new Date(fromMs)).dayFolder;
  const endDayFolder = getIstDateParts(new Date(toMs)).dayFolder;
  let cursorMs = parseIstDateTimeLocal(`${startDayFolder}T00:00`);
  const endMs = parseIstDateTimeLocal(`${endDayFolder}T00:00`);

  if (cursorMs === null || endMs === null) {
    return [];
  }

  const days: IstDateParts[] = [];

  while (cursorMs <= endMs) {
    days.push(getIstDateParts(new Date(cursorMs)));
    cursorMs += IST_DAY_MS;
  }

  return days;
}

export function buildFleetHistoryS3KeyForVehicleDay(
  config: FleetHistoryS3Config,
  vehicleNumber: string,
  day: IstDateParts,
): string {
  const prefix = normalizeFleetHistoryS3Prefix(config.prefix);
  const fileName = `${sanitizeVehicleNumberForFilename(vehicleNumber)}.json`;

  return `${prefix}${day.year}/${day.month}/${day.dayFolder}/${fileName}`;
}

/** Keeps snapshots whose `capturedAt` falls within [fromMs, toMs] inclusive. */
export function filterFleetHistorySnapshotsToTimeRange(
  snapshots: FleetHistorySnapshot[],
  fromMs: number,
  toMs: number,
): FleetHistorySnapshot[] {
  return snapshots.filter((snapshot) => {
    const capturedAtMs = Date.parse(snapshot.capturedAt);

    if (!Number.isFinite(capturedAtMs)) {
      return false;
    }

    return capturedAtMs >= fromMs && capturedAtMs <= toMs;
  });
}