import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatTextField } from "@/lib/fleet/display";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import { formatStatusCategory } from "@/lib/display/telemetry";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";
import { getStatusMarkerColor } from "@/lib/maps/status-colors";
import { UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";

interface TruckHeaderProps {
  vehicle: FleetVehicleViewModel;
}

export function TruckHeader({ vehicle }: TruckHeaderProps) {
  const { currentStatusCategory, rawCurrentStatus } = vehicle;

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle id="truck-detail-heading" className="text-2xl">
              {vehicle.vehicleNumber}
            </CardTitle>
            <CardDescription className="text-base">
              {formatTextField(vehicle.vehicleName)}
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="gap-1.5"
            style={{
              borderColor: getStatusMarkerColor(currentStatusCategory),
              color: getStatusMarkerColor(currentStatusCategory),
            }}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{
                backgroundColor: getStatusMarkerColor(currentStatusCategory),
              }}
            />
            {formatStatusCategory(currentStatusCategory)}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {FLEETX_FIELD_METADATA.currentStatus.label}:
          </span>{" "}
          {rawCurrentStatus.trim() || UNAVAILABLE_METRIC_LABEL}
        </p>
      </CardHeader>
    </Card>
  );
}
