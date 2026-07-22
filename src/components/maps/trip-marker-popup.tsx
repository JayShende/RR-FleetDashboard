import { MapPopupDialog } from "@/components/shared/map-popup-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  formatReportedSpeed,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { TripRoutePointFeatureProperties } from "@/lib/maps/trip-geojson";
import { cn } from "@/lib/utils";

interface TripMarkerPopupProps {
  point: TripRoutePointFeatureProperties;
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

export function TripMarkerPopup({ point, onClose }: TripMarkerPopupProps) {
  const reportedTime = point.timeStamp ?? point.serverTimeIso ?? null;

  return (
    <MapPopupDialog
      title={`Route point ${point.pointIndex + 1}`}
      onClose={onClose}
    >
      <StatusBadge statusCategory={point.statusCategory} />

      <dl className="grid gap-2">
        <DetailRow
          label={FLEETX_FIELD_METADATA.routeTimeStamp.label}
          value={formatTelemetryTimestamp(reportedTime)}
        />
        <DetailRow
          label={FLEETX_FIELD_METADATA.speed.label}
          value={formatReportedSpeed(point.speed)}
        />
        <DetailRow
          label={FLEETX_FIELD_METADATA.status.label}
          value={point.rawStatus || "Unavailable"}
        />
        <DetailRow label="Location" value={point.locationLabel} />
      </dl>
    </MapPopupDialog>
  );
}
