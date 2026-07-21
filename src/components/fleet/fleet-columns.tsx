"use client";

import type { ColumnDef, HeaderContext } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatFleetCount,
  isAvailableMetric,
  UNAVAILABLE_METRIC_LABEL,
} from "@/lib/display/metrics";
import {
  formatReportedSpeed,
  formatStatusCategory,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { formatDriverName, formatMakeModel } from "@/lib/fleet/display";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";
import { getStatusMarkerColor } from "@/lib/maps/status-colors";
import { cn } from "@/lib/utils";

function compareWithUnavailableLast(
  left: number | null | undefined,
  right: number | null | undefined,
): number {
  const leftAvailable = isAvailableMetric(left);
  const rightAvailable = isAvailableMetric(right);

  if (!leftAvailable && !rightAvailable) {
    return 0;
  }

  if (!leftAvailable) {
    return 1;
  }

  if (!rightAvailable) {
    return -1;
  }

  return left - right;
}

function compareTimestamps(
  left: string | null | undefined,
  right: string | null | undefined,
): number {
  const leftTimestamp = left ? Date.parse(left) : Number.NaN;
  const rightTimestamp = right ? Date.parse(right) : Number.NaN;
  const leftAvailable = Number.isFinite(leftTimestamp);
  const rightAvailable = Number.isFinite(rightTimestamp);

  if (!leftAvailable && !rightAvailable) {
    return 0;
  }

  if (!leftAvailable) {
    return 1;
  }

  if (!rightAvailable) {
    return -1;
  }

  return leftTimestamp - rightTimestamp;
}

function SortableHeader({
  label,
  column,
}: {
  label: string;
  column: HeaderContext<FleetVehicleViewModel, unknown>["column"];
}) {
  const sorted = column.getIsSorted();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 h-8 px-2 font-medium"
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUp aria-hidden="true" />
      ) : sorted === "desc" ? (
        <ArrowDown aria-hidden="true" />
      ) : (
        <ArrowUpDown aria-hidden="true" className="text-muted-foreground" />
      )}
      <span className="sr-only">
        {sorted === "asc"
          ? ", sorted ascending"
          : sorted === "desc"
            ? ", sorted descending"
            : ", not sorted"}
      </span>
    </Button>
  );
}

export const fleetColumns: ColumnDef<FleetVehicleViewModel>[] = [
  {
    accessorKey: "vehicleNumber",
    header: ({ column }) => (
      <SortableHeader
        label={FLEETX_FIELD_METADATA.vehicleNumber.label}
        column={column}
      />
    ),
    cell: ({ row }) => (
      <span className="font-medium">{row.original.vehicleNumber}</span>
    ),
    sortingFn: (rowA, rowB) =>
      rowA.original.vehicleNumber.localeCompare(
        rowB.original.vehicleNumber,
        "en-IN",
      ),
  },
  {
    id: "makeModel",
    header: "Make / model",
    cell: ({ row }) =>
      formatMakeModel(
        row.original.vehicleMake,
        row.original.vehicleModel,
      ),
    enableSorting: false,
  },
  {
    accessorKey: "driverName",
    header: FLEETX_FIELD_METADATA.driverName.label,
    cell: ({ row }) => formatDriverName(row.original.driverName),
    enableSorting: false,
  },
  {
    id: "status",
    accessorFn: (row) => row.statusCategory,
    header: ({ column }) => (
      <SortableHeader label={FLEETX_FIELD_METADATA.status.label} column={column} />
    ),
    cell: ({ row }) => {
      const { statusCategory, rawStatus } = row.original;

      return (
        <div className="space-y-1">
          <Badge
            variant="outline"
            className="gap-1.5"
            style={{
              borderColor: getStatusMarkerColor(statusCategory),
              color: getStatusMarkerColor(statusCategory),
            }}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{
                backgroundColor: getStatusMarkerColor(statusCategory),
              }}
            />
            {formatStatusCategory(statusCategory)}
          </Badge>
          <p className="max-w-40 truncate text-xs text-muted-foreground">
            {rawStatus.trim() || UNAVAILABLE_METRIC_LABEL}
          </p>
        </div>
      );
    },
    sortingFn: (rowA, rowB) =>
      rowA.original.statusCategory.localeCompare(rowB.original.statusCategory),
  },
  {
    accessorKey: "speed",
    header: ({ column }) => (
      <SortableHeader label={FLEETX_FIELD_METADATA.speed.label} column={column} />
    ),
    cell: ({ row }) => formatReportedSpeed(row.original.speed),
    sortingFn: (rowA, rowB) =>
      compareWithUnavailableLast(rowA.original.speed, rowB.original.speed),
  },
  {
    id: "location",
    header: FLEETX_FIELD_METADATA.address.label,
    cell: ({ row }) => (
      <span
        className={cn(
          "block max-w-56 truncate",
          row.original.location.label === "Location unavailable" &&
            "text-muted-foreground",
        )}
      >
        {row.original.location.label}
      </span>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "totalOdometer",
    header: ({ column }) => (
      <SortableHeader
        label={FLEETX_FIELD_METADATA.totalOdometer.label}
        column={column}
      />
    ),
    cell: ({ row }) => formatFleetCount(row.original.totalOdometer),
    sortingFn: (rowA, rowB) =>
      compareWithUnavailableLast(
        rowA.original.totalOdometer,
        rowB.original.totalOdometer,
      ),
  },
  {
    accessorKey: "totalFuelConsumption",
    header: FLEETX_FIELD_METADATA.totalFuelConsumption.label,
    cell: ({ row }) =>
      formatFleetCount(row.original.totalFuelConsumption),
    enableSorting: false,
  },
  {
    accessorKey: "mileage",
    header: ({ column }) => (
      <SortableHeader
        label={FLEETX_FIELD_METADATA.mileage.label}
        column={column}
      />
    ),
    cell: ({ row }) => formatFleetCount(row.original.mileage),
    sortingFn: (rowA, rowB) =>
      compareWithUnavailableLast(rowA.original.mileage, rowB.original.mileage),
  },
  {
    accessorKey: "lastUpdatedAt",
    header: ({ column }) => (
      <SortableHeader
        label={FLEETX_FIELD_METADATA.lastUpdatedAt.label}
        column={column}
      />
    ),
    cell: ({ row }) => formatTelemetryTimestamp(row.original.lastUpdatedAt),
    sortingFn: (rowA, rowB) =>
      compareTimestamps(
        rowA.original.lastUpdatedAt,
        rowB.original.lastUpdatedAt,
      ),
  },
];

export const FLEET_TABLE_PAGE_SIZES = [10, 25, 50, 100] as const;

export const DEFAULT_FLEET_TABLE_PAGE_SIZE = 25;
