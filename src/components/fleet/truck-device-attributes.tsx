import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import { getVisibleDeviceAttributes } from "@/lib/fleet/display";
import type { PublicDeviceAttributes } from "@/lib/fleetx/view-models";

interface TruckDeviceAttributesProps {
  attributes: PublicDeviceAttributes;
}

export function TruckDeviceAttributes({
  attributes,
}: TruckDeviceAttributesProps) {
  const visibleAttributes = getVisibleDeviceAttributes(attributes);

  if (visibleAttributes.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reported device data</CardTitle>
        <CardDescription>
          Optional provider-reported device values supplied by Fleetx when
          available.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          {visibleAttributes.map((attribute) => (
            <TruckDetailField
              key={attribute.key}
              label={attribute.label}
              value={attribute.value}
            />
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
