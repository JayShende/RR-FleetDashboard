import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  formatReportedSpeed,
  formatStatusCategory,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { FleetVehicleFeatureProperties } from "@/lib/maps/fleet-geojson";
import { getStatusMarkerColor } from "@/lib/maps/status-colors";
import { cn } from "@/lib/utils";

interface FleetPopupProps {
  vehicle: FleetVehicleFeatureProperties;
  onClose: () => void;
}

function DetailRow({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-0.5", className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

export function FleetPopup({ vehicle, onClose }: FleetPopupProps) {
  const driverLabel =
    vehicle.driverName.trim().length > 0
      ? vehicle.driverName
      : "Unavailable";
  const truckDetailHref = `/fleet/${vehicle.vehicleId}`;

  return (
    <div
      className="w-64 space-y-3 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-md"
      role="dialog"
      aria-label={`Details for ${vehicle.vehicleNumber}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm font-semibold">{vehicle.vehicleNumber}</p>
          <Badge
            variant="outline"
            className="gap-1.5"
            style={{
              borderColor: getStatusMarkerColor(vehicle.statusCategory),
              color: getStatusMarkerColor(vehicle.statusCategory),
            }}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{
                backgroundColor: getStatusMarkerColor(vehicle.statusCategory),
              }}
            />
            {formatStatusCategory(vehicle.statusCategory)}
          </Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={onClose}
        >
          Close
        </Button>
      </div>

      <dl className="grid gap-2">
        <DetailRow
          label={FLEETX_FIELD_METADATA.status.label}
          value={vehicle.rawStatus || "Unavailable"}
        />
        <DetailRow
          label={FLEETX_FIELD_METADATA.speed.label}
          value={formatReportedSpeed(vehicle.speed)}
        />
        <DetailRow label="Driver" value={driverLabel} />
        <DetailRow label="Location" value={vehicle.locationLabel} />
        <DetailRow
          label={FLEETX_FIELD_METADATA.lastUpdatedAt.label}
          value={formatTelemetryTimestamp(vehicle.lastUpdatedAt)}
        />
      </dl>

      <Link
        href={truckDetailHref}
        className={cn(buttonVariants({ variant: "default" }), "w-full")}
      >
        View truck details
      </Link>
    </div>
  );
}
