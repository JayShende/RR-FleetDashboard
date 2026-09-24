import { DieselEstimatePanel } from "@/components/fleet/diesel-estimate";
import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatFleetCount,
  formatOdometerKm,
  isAvailableMetric,
  UNAVAILABLE_METRIC_LABEL,
} from "@/lib/display/metrics";
import {
  formatReportedDuration,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import {
  FLEETX_FIELD_METADATA,
  getFieldAvailabilityLabel,
} from "@/lib/fleetx/field-metadata";
import { getCurrentTripOdometer } from "@/lib/fleet/current-trip-odometer";
import type { SpeedSample } from "@/lib/diesel/consumption";
import type {
  LatestTripSummaryViewModel,
  RoutePointViewModel,
} from "@/lib/fleetx/view-models";
import { getRoutePointReportedTime } from "@/lib/trips/route-timeline-display";

interface TripMetricsProps {
  trip: LatestTripSummaryViewModel;
  routes: RoutePointViewModel[];
  currentTotalOdometer?: number | null;
}

function tripSpeedSamples(routes: RoutePointViewModel[]): SpeedSample[] {
  const samples: SpeedSample[] = [];

  for (const route of routes) {
    const reportedTime = getRoutePointReportedTime(route);

    if (!reportedTime || !isAvailableMetric(route.speed)) {
      continue;
    }

    const atMs = Date.parse(reportedTime);

    if (!Number.isFinite(atMs)) {
      continue;
    }

    samples.push({ atMs, speed: route.speed });
  }

  return samples;
}

export function TripMetrics({
  trip,
  routes,
  currentTotalOdometer,
}: TripMetricsProps) {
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
        <DieselEstimatePanel
          idPrefix="trip-diesel"
          kilometers={isAvailableMetric(trip.tOdo) ? trip.tOdo : null}
          samples={tripSpeedSamples(routes)}
        />
      </CardContent>
    </Card>
  );
}
