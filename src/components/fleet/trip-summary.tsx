import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDriverName, formatLocationLabel } from "@/lib/fleet/display";
import {
  FLEETX_FIELD_METADATA,
  getFieldAvailabilityLabel,
} from "@/lib/fleetx/field-metadata";
import type { LatestTripSummaryViewModel } from "@/lib/fleetx/view-models";

interface TripSummaryProps {
  trip: LatestTripSummaryViewModel;
}

export function TripSummary({ trip }: TripSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Latest trip summary</CardTitle>
        <CardDescription>
          Verified Fleetx start and latest/end locations for the current latest
          trip. End coordinates are not a planned destination.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.tripId.label}
            value={trip.tripId}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.driverName.label}
            value={formatDriverName(trip.driverName)}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.sAddress.label}
            value={formatLocationLabel(trip.startLocation)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.sAddress,
            )}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.eAddress.label}
            value={formatLocationLabel(trip.endLocation)}
            availabilityNote={getFieldAvailabilityLabel(
              FLEETX_FIELD_METADATA.eAddress,
            )}
          />
        </dl>
      </CardContent>
    </Card>
  );
}
