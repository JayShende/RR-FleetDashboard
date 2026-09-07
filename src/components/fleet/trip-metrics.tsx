import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatFleetCount, formatOdometerKm, UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";
import {
  formatReportedDuration,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import {
  FLEETX_FIELD_METADATA,
  getFieldAvailabilityLabel,
} from "@/lib/fleetx/field-metadata";
import { getCurrentTripOdometer } from "@/lib/fleet/current-trip-odometer";
import type { LatestTripSummaryViewModel } from "@/lib/fleetx/view-models";

interface TripMetricsProps {
  trip: LatestTripSummaryViewModel;
  currentTotalOdometer?: number | null;
}

export function TripMetrics({ trip, currentTotalOdometer }: TripMetricsProps) {
  const currentTripOdometer = getCurrentTripOdometer(
    currentTotalOdometer,
    trip.sOdo,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trip metrics</CardTitle>
        <CardDescription>
            Fleetx-reported summary values, plus current trip odometer derived
            from live total odometer minus trip start odometer.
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
            value={formatOdometerKm(trip.tOdo)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.tOdo,
            )}
          />
          <TruckDetailField
            label="Current trip odometer"
            value={formatOdometerKm(currentTripOdometer)}
            availabilityNote="Derived as live total odometer minus latest-trip start odometer. Not a Fleetx-reported field."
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
            value={formatOdometerKm(trip.sOdo)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.sOdo,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.eOdo.label}
            value={formatOdometerKm(trip.eOdo)}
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
