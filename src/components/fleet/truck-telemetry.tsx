import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { StaleDataBadge } from "@/components/shared/stale-data-badge";
import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import {
  formatFleetCount,
  formatOdometerKm,
  UNAVAILABLE_METRIC_LABEL,
} from "@/lib/display/metrics";
import {
  formatReportedDuration,
  formatReportedSpeed,
  formatStatusCategory,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import {
  formatCoordinatePair,
  formatDriverName,
  formatLocationLabel,
} from "@/lib/fleet/display";
import {
  FLEETX_FIELD_METADATA,
  getFieldAvailabilityLabel,
} from "@/lib/fleetx/field-metadata";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

interface TruckTelemetryProps {
  vehicle: FleetVehicleViewModel;
}

export function TruckTelemetry({ vehicle }: TruckTelemetryProps) {
  const engineOnDuration = formatReportedDuration(vehicle.durationEngineOn);
  const addressMissing = !vehicle.location.address;
  const hasCoordinates =
    vehicle.location.latitude !== null && vehicle.location.longitude !== null;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle>Live telemetry</CardTitle>
            <CardDescription>
              Current operational readings reported by Fleetx.
            </CardDescription>
          </div>
          <StaleDataBadge lastUpdatedAt={vehicle.lastUpdatedAt} />
        </div>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.driverName.label}
            value={formatDriverName(vehicle.driverName)}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.currentStatus.label}
            value={formatStatusCategory(vehicle.currentStatusCategory)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.currentStatus,
            )}
          />
          <TruckDetailField
            label="Current status detail"
            value={vehicle.rawCurrentStatus.trim() || UNAVAILABLE_METRIC_LABEL}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.currentStatus,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.speed.label}
            value={formatReportedSpeed(vehicle.speed)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.speed,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.address.label}
            value={formatLocationLabel(vehicle.location)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.address,
            )}
          />
          {addressMissing ? (
            <EmptyState
              compact
              title="Address unavailable"
              description={
                hasCoordinates
                  ? "Showing coordinates because Fleetx did not provide an address."
                  : "Fleetx did not provide an address or usable coordinates."
              }
            />
          ) : null}
          <TruckDetailField
            label="Coordinates"
            value={formatCoordinatePair(
              vehicle.location.latitude,
              vehicle.location.longitude,
            )}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.latitude,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.lastUpdatedAt.label}
            value={formatTelemetryTimestamp(vehicle.lastUpdatedAt)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.lastUpdatedAt,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.totalOdometer.label}
            value={formatOdometerKm(vehicle.totalOdometer)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.totalOdometer,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.totalFuelConsumption.label}
            value={formatFleetCount(vehicle.totalFuelConsumption)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.totalFuelConsumption,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.mileage.label}
            value={formatFleetCount(vehicle.mileage)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.mileage,
            )}
          />
          {engineOnDuration ? (
            <TruckDetailField
              label={FLEETX_FIELD_METADATA.durationEngineOn.label}
              value={engineOnDuration}
              availabilityNote={getFieldAvailabilityLabel(
                FLEETX_FIELD_METADATA.durationEngineOn,
              )}
            />
          ) : null}
        </dl>
      </CardContent>
    </Card>
  );
}
