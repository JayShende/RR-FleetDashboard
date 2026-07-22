import Link from "next/link";

import { MapPopupDialog } from "@/components/shared/map-popup-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  formatReportedSpeed,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { FleetVehicleFeatureProperties } from "@/lib/maps/fleet-geojson";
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
    <MapPopupDialog
      title={vehicle.vehicleNumber}
      onClose={onClose}
    >
      <StatusBadge statusCategory={vehicle.statusCategory} />

      <dl className="grid gap-2">
        <DetailRow
          label={FLEETX_FIELD_METADATA.currentStatus.label}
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
    </MapPopupDialog>
  );
}
