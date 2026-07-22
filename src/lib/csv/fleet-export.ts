import { formatFleetCount } from "@/lib/display/metrics";
import {
  formatReportedSpeed,
  formatStatusCategory,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { formatDriverName, formatMakeModel } from "@/lib/fleet/display";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

export interface FleetExportColumn {
  header: string;
  getValue: (vehicle: FleetVehicleViewModel) => string;
}

/** Approved operational columns aligned with the fleet explorer table. */
export const FLEET_EXPORT_COLUMNS: readonly FleetExportColumn[] = [
  {
    header: FLEETX_FIELD_METADATA.vehicleNumber.label,
    getValue: (vehicle) => vehicle.vehicleNumber,
  },
  {
    header: "Make / model",
    getValue: (vehicle) =>
      formatMakeModel(vehicle.vehicleMake, vehicle.vehicleModel),
  },
  {
    header: FLEETX_FIELD_METADATA.driverName.label,
    getValue: (vehicle) => formatDriverName(vehicle.driverName),
  },
  {
    header: "Normalized status",
    getValue: (vehicle) =>
      formatStatusCategory(vehicle.currentStatusCategory),
  },
  {
    header: FLEETX_FIELD_METADATA.currentStatus.label,
    getValue: (vehicle) =>
      vehicle.rawCurrentStatus.trim() || "Unavailable",
  },
  {
    header: FLEETX_FIELD_METADATA.speed.label,
    getValue: (vehicle) => formatReportedSpeed(vehicle.speed),
  },
  {
    header: FLEETX_FIELD_METADATA.address.label,
    getValue: (vehicle) => vehicle.location.label,
  },
  {
    header: FLEETX_FIELD_METADATA.totalOdometer.label,
    getValue: (vehicle) => formatFleetCount(vehicle.totalOdometer),
  },
  {
    header: FLEETX_FIELD_METADATA.totalFuelConsumption.label,
    getValue: (vehicle) => formatFleetCount(vehicle.totalFuelConsumption),
  },
  {
    header: FLEETX_FIELD_METADATA.mileage.label,
    getValue: (vehicle) => formatFleetCount(vehicle.mileage),
  },
  {
    header: FLEETX_FIELD_METADATA.lastUpdatedAt.label,
    getValue: (vehicle) => formatTelemetryTimestamp(vehicle.lastUpdatedAt),
  },
] as const;

/** Escapes one CSV cell and neutralizes spreadsheet formula injection. */
export function escapeCsvCell(value: string): string {
  let escaped = value;

  if (FORMULA_PREFIX_PATTERN.test(escaped)) {
    escaped = `'${escaped}`;
  }

  if (/[",\n\r]/.test(escaped)) {
    return `"${escaped.replace(/"/g, '""')}"`;
  }

  return escaped;
}

export function formatCsvRow(cells: readonly string[]): string {
  return cells.map(escapeCsvCell).join(",");
}

export function buildFleetExportFilename(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const seconds = String(date.getUTCSeconds()).padStart(2, "0");

  return `fleet-current-${year}${month}${day}-${hours}${minutes}${seconds}.csv`;
}

export function vehicleToExportRow(vehicle: FleetVehicleViewModel): string[] {
  return FLEET_EXPORT_COLUMNS.map((column) => column.getValue(vehicle));
}

/** Builds a current fleet CSV snapshot with one header row and one row per vehicle. */
export function buildFleetExportCsv(
  vehicles: readonly FleetVehicleViewModel[],
): string {
  const lines = [
    formatCsvRow(FLEET_EXPORT_COLUMNS.map((column) => column.header)),
    ...vehicles.map((vehicle) => formatCsvRow(vehicleToExportRow(vehicle))),
  ];

  return `${lines.join("\r\n")}\r\n`;
}
