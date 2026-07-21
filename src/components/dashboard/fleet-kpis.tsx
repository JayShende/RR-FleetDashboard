import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatFleetCount, formatUtilization } from "@/lib/display/metrics";
import {
  FLEETX_FIELD_METADATA,
  getFieldAvailabilityLabel,
} from "@/lib/fleetx/field-metadata";
import type { FleetSnapshotViewModel } from "@/lib/fleetx/view-models";
import { cn } from "@/lib/utils";
import { Info } from "lucide-react";

interface FleetKpisProps {
  snapshot: FleetSnapshotViewModel | undefined;
  isLoading: boolean;
}

interface StatusMetric {
  key: keyof FleetSnapshotViewModel;
  label: string;
  accentClass?: string;
}

const STATUS_METRICS: StatusMetric[] = [
  {
    key: "totalVehicles",
    label: FLEETX_FIELD_METADATA.totalVehicles.label,
  },
  {
    key: "runningVehicles",
    label: FLEETX_FIELD_METADATA.runningVehicles.label,
    accentClass: "text-status-running",
  },
  {
    key: "idleVehicles",
    label: FLEETX_FIELD_METADATA.idleVehicles.label,
    accentClass: "text-status-idle-foreground",
  },
  {
    key: "parkedVehicles",
    label: FLEETX_FIELD_METADATA.parkedVehicles.label,
    accentClass: "text-status-parked",
  },
  {
    key: "disconnectedVehicles",
    label: FLEETX_FIELD_METADATA.disconnectedVehicles.label,
    accentClass: "text-status-disconnected",
  },
  {
    key: "unreachableVehicles",
    label: FLEETX_FIELD_METADATA.unreachableVehicles.label,
    accentClass: "text-status-unreachable",
  },
  {
    key: "removedVehicles",
    label: FLEETX_FIELD_METADATA.removedVehicles.label,
  },
  {
    key: "nopowerVehicles",
    label: FLEETX_FIELD_METADATA.nopowerVehicles.label,
  },
  {
    key: "batteryDischargedVehicles",
    label: FLEETX_FIELD_METADATA.batteryDischargedVehicles.label,
  },
];

const HEALTH_METRICS = [
  {
    key: "utilization" as const,
    label: FLEETX_FIELD_METADATA.utilization.label,
    format: formatUtilization,
    meta: FLEETX_FIELD_METADATA.utilization,
  },
  {
    key: "alarms" as const,
    label: FLEETX_FIELD_METADATA.alarms.label,
    format: formatFleetCount,
    meta: FLEETX_FIELD_METADATA.alarms,
  },
  {
    key: "dtc" as const,
    label: FLEETX_FIELD_METADATA.dtc.label,
    format: formatFleetCount,
    meta: FLEETX_FIELD_METADATA.dtc,
  },
];

function MetricCard({
  label,
  value,
  isLoading,
  accentClass,
  availabilityNote,
}: {
  label: string;
  value: string;
  isLoading: boolean;
  accentClass?: string;
  availabilityNote?: string | null;
}) {
  return (
    <Card size="sm" className="min-w-0">
      <CardHeader className="pb-0">
        <div className="flex items-start justify-between gap-2">
          <CardDescription className="line-clamp-2">{label}</CardDescription>
          {availabilityNote ? (
            <Tooltip>
              <TooltipTrigger
                aria-label={`About ${label}`}
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Info aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>{availabilityNote}</TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-16" aria-hidden="true" />
        ) : (
          <p
            className={cn(
              "text-2xl font-semibold tabular-nums tracking-tight",
              accentClass,
            )}
          >
            {value}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function FleetKpis({ snapshot, isLoading }: FleetKpisProps) {
  return (
    <div className="space-y-4">
      <section aria-labelledby="fleet-status-heading" className="space-y-3">
        <div>
          <h3
            id="fleet-status-heading"
            className="text-sm font-medium tracking-tight"
          >
            Fleet status
          </h3>
          <p className="text-sm text-muted-foreground">
            Live vehicle counts reported by Fleetx.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {STATUS_METRICS.map((metric) => (
            <MetricCard
              key={metric.key}
              label={metric.label}
              value={formatFleetCount(snapshot?.[metric.key] as number | undefined)}
              isLoading={isLoading}
              accentClass={metric.accentClass}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="fleet-health-heading" className="space-y-3">
        <div>
          <h3
            id="fleet-health-heading"
            className="text-sm font-medium tracking-tight"
          >
            Fleet health
          </h3>
          <p className="text-sm text-muted-foreground">
            Utilization, alarms, and diagnostic trouble codes from Fleetx.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {HEALTH_METRICS.map((metric) => (
            <MetricCard
              key={metric.key}
              label={metric.label}
              value={metric.format(snapshot?.[metric.key])}
              isLoading={isLoading}
              availabilityNote={getFieldAvailabilityLabel(metric.meta)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export function FleetKpisSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fleet metrics</CardTitle>
        <CardDescription>Loading Fleetx counters…</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
