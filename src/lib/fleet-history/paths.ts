import path from "node:path";

export const DEFAULT_FLEET_HISTORY_ROOT = "./fleethistory";
export const IST_TIMEZONE = "Asia/Kolkata";

export interface IstDateParts {
  year: string;
  month: string;
  dayFolder: string;
}

/** Resolves IST calendar date parts used for on-disk day folders. */
export function getIstDateParts(date: Date): IstDateParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Unable to resolve IST calendar date parts.");
  }

  return {
    year,
    month,
    dayFolder: `${year}-${month}-${day}`,
  };
}

/** Sanitizes vehicle numbers so they are safe as single-segment filenames. */
export function sanitizeVehicleNumberForFilename(vehicleNumber: string): string {
  const sanitized = vehicleNumber
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 200);

  return sanitized.length > 0 ? sanitized : "unknown";
}

export function resolveFleetHistoryFilePath(
  root: string,
  vehicleNumber: string,
  date: Date,
): string {
  const { year, month, dayFolder } = getIstDateParts(date);
  const sanitized = sanitizeVehicleNumberForFilename(vehicleNumber);

  return path.join(root, year, month, dayFolder, `${sanitized}.json`);
}

export function getFleetHistoryRoot(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const configuredRoot = env.FLEET_HISTORY_ROOT?.trim();

  return configuredRoot && configuredRoot.length > 0
    ? configuredRoot
    : DEFAULT_FLEET_HISTORY_ROOT;
}
