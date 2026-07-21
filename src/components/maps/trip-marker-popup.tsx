import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatReportedSpeed,
  formatStatusCategory,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { TripRoutePointFeatureProperties } from "@/lib/maps/trip-geojson";
import { getStatusMarkerColor } from "@/lib/maps/status-colors";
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
  const reportedTime =
    point.timeStamp ?? point.serverTimeIso ?? null;

  return (
    <div
      className="w-64 space-y-3 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-md"
      role="dialog"
      aria-label={`Route point ${point.pointIndex + 1}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold">
            Route point {point.pointIndex + 1}
          </p>
          <Badge
            variant="outline"
            className="gap-1.5"
            style={{
              borderColor: getStatusMarkerColor(point.statusCategory),
              color: getStatusMarkerColor(point.statusCategory),
            }}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{
                backgroundColor: getStatusMarkerColor(point.statusCategory),
              }}
            />
            {formatStatusCategory(point.statusCategory)}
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
    </div>
  );
}
