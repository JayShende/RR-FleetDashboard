import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { formatFleetCount } from "@/lib/display/metrics";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { FleetSnapshotViewModel } from "@/lib/fleetx/view-models";

interface FuelSensorSummaryProps {
  snapshot: FleetSnapshotViewModel | undefined;
  isLoading: boolean;
}

const FUEL_SENSOR_METRICS = [
  {
    key: "fuelSensorWorking" as const,
    label: FLEETX_FIELD_METADATA.fuelSensorWorking.label,
  },
  {
    key: "fuelSensorDisconnected" as const,
    label: FLEETX_FIELD_METADATA.fuelSensorDisconnected.label,
  },
  {
    key: "fuelSensorStuck" as const,
    label: FLEETX_FIELD_METADATA.fuelSensorStuck.label,
  },
  {
    key: "fuelSensorUncalibrated" as const,
    label: FLEETX_FIELD_METADATA.fuelSensorUncalibrated.label,
  },
];

export function FuelSensorSummary({
  snapshot,
  isLoading,
}: FuelSensorSummaryProps) {
  return (
    <section aria-labelledby="fuel-sensor-heading" className="space-y-4">
      <div className="space-y-1">
        <h2
          id="fuel-sensor-heading"
          className="text-sm font-medium tracking-tight"
        >
          Fuel sensor health
        </h2>
        <p className="text-sm text-muted-foreground">
          Fleetx-reported fuel sensor counters across the fleet.
        </p>
      </div>
      <Separator />
      <dl className="grid gap-x-6 gap-y-5 py-1 sm:grid-cols-2 xl:grid-cols-4">
        {FUEL_SENSOR_METRICS.map((metric) => (
          <div key={metric.key} className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">{metric.label}</dt>
            <dd className="text-2xl font-semibold tabular-nums tracking-tight">
              {isLoading ? (
                <Skeleton className="h-7 w-14" aria-hidden="true" />
              ) : (
                formatFleetCount(snapshot?.[metric.key])
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
