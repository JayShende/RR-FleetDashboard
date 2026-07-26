import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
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
import type { ReactNode } from "react";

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

function MetricSection({
  title,
  description,
  headingId,
  children,
}: {
  title: string;
  description: string;
  headingId: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="space-y-1">
        <h2 id={headingId} className="text-sm font-medium tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Separator />
      {children}
    </section>
  );
}

function MetricGrid({
  children,
  columns = "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5",
}: {
  children: ReactNode;
  columns?: string;
}) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-5 py-1", columns)}>
      {children}
    </dl>
  );
}

function MetricItem({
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
    <div className="min-w-0 space-y-1">
      <dt className="flex items-center gap-1 text-xs text-muted-foreground">
        <span className="line-clamp-2">{label}</span>
        {availabilityNote ? (
          <Tooltip>
            <TooltipTrigger
              aria-label={`About ${label}`}
              className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Info aria-hidden="true" className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent>{availabilityNote}</TooltipContent>
          </Tooltip>
        ) : null}
      </dt>
      <dd>
        {isLoading ? (
          <Skeleton className="h-7 w-14" aria-hidden="true" />
        ) : (
          <span
            className={cn(
              "text-2xl font-semibold tabular-nums tracking-tight",
              accentClass,
            )}
          >
            {value}
          </span>
        )}
      </dd>
    </div>
  );
}

export function FleetKpis({ snapshot, isLoading }: FleetKpisProps) {
  return (
    <div className="space-y-8">
      <MetricSection
        headingId="fleet-status-heading"
        title="Fleet status"
        description="Live vehicle counts reported by Fleetx."
      >
        <MetricGrid>
          {STATUS_METRICS.map((metric) => (
            <MetricItem
              key={metric.key}
              label={metric.label}
              value={formatFleetCount(snapshot?.[metric.key] as number | undefined)}
              isLoading={isLoading}
              accentClass={metric.accentClass}
            />
          ))}
        </MetricGrid>
      </MetricSection>

      <MetricSection
        headingId="fleet-health-heading"
        title="Fleet health"
        description="Utilization, alarms, and diagnostic trouble codes."
      >
        <MetricGrid columns="sm:grid-cols-2 xl:grid-cols-3">
          {HEALTH_METRICS.map((metric) => (
            <MetricItem
              key={metric.key}
              label={metric.label}
              value={metric.format(snapshot?.[metric.key])}
              isLoading={isLoading}
              availabilityNote={getFieldAvailabilityLabel(metric.meta)}
            />
          ))}
        </MetricGrid>
      </MetricSection>
    </div>
  );
}

export function FleetKpisSkeleton() {
  return (
    <div className="space-y-8" aria-hidden="true">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
