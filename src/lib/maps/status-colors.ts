import type { VehicleStatusCategory } from "@/lib/fleetx/normalize/status";

/** Hex colors aligned with operational status tokens in globals.css. */
export const STATUS_MARKER_COLORS: Record<VehicleStatusCategory, string> = {
  RUNNING: "#15803d",
  IDLE: "#ca8a04",
  PARKED: "#2563eb",
  DISCONNECTED: "#525252",
  UNREACHABLE: "#dc2626",
  REMOVED: "#6b7280",
  NO_POWER: "#ea580c",
  BATTERY_DISCHARGED: "#c2410c",
  IN_SHOP: "#6366f1",
  IMMOBILISED: "#7c3aed",
  STANDBY: "#0891b2",
  DISABLED: "#9ca3af",
  UNKNOWN: "#737373",
};

const STATUS_MATCH_ORDER = Object.keys(
  STATUS_MARKER_COLORS,
) as VehicleStatusCategory[];

/** Builds a Mapbox match expression for status-based marker colors. */
export function buildStatusColorExpression(): unknown[] {
  const expression: unknown[] = [
    "match",
    ["get", "statusCategory"],
  ];

  for (const category of STATUS_MATCH_ORDER) {
    expression.push(category, STATUS_MARKER_COLORS[category]);
  }

  expression.push(STATUS_MARKER_COLORS.UNKNOWN);
  return expression;
}

export function getStatusMarkerColor(
  category: VehicleStatusCategory,
): string {
  return STATUS_MARKER_COLORS[category] ?? STATUS_MARKER_COLORS.UNKNOWN;
}
