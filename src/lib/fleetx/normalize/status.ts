export const VEHICLE_STATUS_CATEGORIES = [
  "RUNNING",
  "IDLE",
  "PARKED",
  "DISCONNECTED",
  "UNREACHABLE",
  "REMOVED",
  "NO_POWER",
  "BATTERY_DISCHARGED",
  "IN_SHOP",
  "IMMOBILISED",
  "STANDBY",
  "DISABLED",
  "UNKNOWN",
] as const;

export type VehicleStatusCategory =
  (typeof VEHICLE_STATUS_CATEGORIES)[number];

const STATUS_ALIASES: Readonly<Record<string, VehicleStatusCategory>> = {
  RUNNING: "RUNNING",
  IDLE: "IDLE",
  PARKED: "PARKED",
  DISCONNECTED: "DISCONNECTED",
  UNREACHABLE: "UNREACHABLE",
  REMOVED: "REMOVED",
  NOPOWER: "NO_POWER",
  NO_POWER: "NO_POWER",
  BATTERYDISCHARGED: "BATTERY_DISCHARGED",
  BATTERY_DISCHARGED: "BATTERY_DISCHARGED",
  INSHOP: "IN_SHOP",
  IN_SHOP: "IN_SHOP",
  IMMOBILISED: "IMMOBILISED",
  IMMOBILIZED: "IMMOBILISED",
  STANDBY: "STANDBY",
  DISABLED: "DISABLED",
};

/** Maps Fleetx's open-ended status strings to stable UI categories. */
export function normalizeVehicleStatus(
  rawStatus: string | null | undefined,
): VehicleStatusCategory {
  if (!rawStatus) {
    return "UNKNOWN";
  }

  const key = rawStatus.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return STATUS_ALIASES[key] ?? "UNKNOWN";
}
