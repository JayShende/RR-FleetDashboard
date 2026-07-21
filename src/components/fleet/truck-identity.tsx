import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import {
  formatTextField,
  formatVehicleYear,
} from "@/lib/fleet/display";
import {
  FLEETX_FIELD_METADATA,
} from "@/lib/fleetx/field-metadata";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

interface TruckIdentityProps {
  vehicle: FleetVehicleViewModel;
}

export function TruckIdentity({ vehicle }: TruckIdentityProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Vehicle identity</CardTitle>
        <CardDescription>
          Registration and profile details reported by Fleetx.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.vehicleNumber.label}
            value={vehicle.vehicleNumber}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.vehicleName.label}
            value={formatTextField(vehicle.vehicleName)}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.vehicleMake.label}
            value={formatTextField(vehicle.vehicleMake)}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.vehicleModel.label}
            value={formatTextField(vehicle.vehicleModel)}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.vehicleYear.label}
            value={formatVehicleYear(vehicle.vehicleYear)}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.vehicleTypeValue.label}
            value={formatTextField(vehicle.vehicleType)}
          />
          <TruckDetailField
            label={FLEETX_FIELD_METADATA.fuelType.label}
            value={formatTextField(vehicle.fuelType)}
          />
        </dl>
      </CardContent>
    </Card>
  );
}
