import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatFleetCount, UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";
import {
  formatReportedDuration,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import {
  FLEETX_FIELD_METADATA,
  getFieldAvailabilityLabel,
} from "@/lib/fleetx/field-metadata";
import type { LatestTripSummaryViewModel } from "@/lib/fleetx/view-models";

interface TripMetricsProps {
  trip: LatestTripSummaryViewModel;
}

export function TripMetrics({ trip }: TripMetricsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trip metrics</CardTitle>
        <CardDescription>
          Fleetx-reported summary values without recalculated or derived metrics.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.sDate.label}
            value={formatTelemetryTimestamp(trip.sDate)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.sDate,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.eDate.label}
            value={formatTelemetryTimestamp(trip.eDate)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.eDate,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tOdo.label}
            value={formatFleetCount(trip.tOdo)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tOdo,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tFuel.label}
            value={formatFleetCount(trip.tFuel)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tFuel,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tripMileage.label}
            value={formatFleetCount(trip.mileage)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tripMileage,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tripDuration.label}
            value={
              formatReportedDuration(trip.duration) ?? UNAVAILABLE_METRIC_LABEL
            }
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tripDuration,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.sOdo.label}
            value={formatFleetCount(trip.sOdo)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.sOdo,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.eOdo.label}
            value={formatFleetCount(trip.eOdo)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.eOdo,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.sFuel.label}
            value={formatFleetCount(trip.sFuel)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.sFuel,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.eFuel.label}
            value={formatFleetCount(trip.eFuel)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.eFuel,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tripScore.label}
            value={formatFleetCount(trip.score)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tripScore,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tripAlarm.label}
            value={formatFleetCount(trip.alarm)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tripAlarm,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tripDtc.label}
            value={formatFleetCount(trip.dtc)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tripDtc,
            )}
          />
        </dl>
      </CardContent>
    </Card>
  );
}
