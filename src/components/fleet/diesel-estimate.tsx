"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";
import {
  DIESEL_ESTIMATE_RULE,
  estimateDieselConsumption,
  isTruckClass,
  TRUCK_CLASS_LABELS,
  TRUCK_CLASSES,
  type SpeedSample,
  type TruckClass,
} from "@/lib/diesel/consumption";

interface DieselEstimatePanelProps {
  idPrefix: string;
  kilometers: number | null;
  samples: SpeedSample[];
}

function formatKmPerLiter(value: number): string {
  return `${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} km/L`;
}

function formatLiters(value: number | null): string {
  if (value === null) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return `${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} L`;
}

function formatDuration(durationMs: number): string {
  const totalMinutes = Math.round(durationMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  return `${hours} h ${minutes} min`;
}

export function DieselEstimatePanel({
  idPrefix,
  kilometers,
  samples,
}: DieselEstimatePanelProps) {
  const [truckClass, setTruckClass] = useState<TruckClass>("6");
  const estimate = useMemo(
    () => estimateDieselConsumption(truckClass, kilometers, samples),
    [kilometers, samples, truckClass],
  );

  return (
    <div className="space-y-4 border-t pt-4">
      <div className="flex items-center gap-1.5">
        <h4 className="text-sm font-medium">Estimated diesel</h4>
        <Tooltip>
          <TooltipTrigger
            aria-label="About estimated diesel"
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Info aria-hidden="true" className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent className="block max-w-sm text-left whitespace-normal">
            {DIESEL_ESTIMATE_RULE}
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="max-w-xs space-y-2">
        <Label htmlFor={`${idPrefix}-truck-class`}>Truck class</Label>
        <Select
          value={truckClass}
          onValueChange={(value) => {
            if (value && isTruckClass(value)) {
              setTruckClass(value);
            }
          }}
        >
          <SelectTrigger id={`${idPrefix}-truck-class`} className="w-full">
            <SelectValue placeholder="Select tyre class" />
          </SelectTrigger>
          <SelectContent>
            {TRUCK_CLASSES.map((value) => (
              <SelectItem key={value} value={value}>
                {TRUCK_CLASS_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Class average</dt>
          <dd className="text-sm font-medium">
            {formatKmPerLiter(estimate.kmPerLiter)}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Estimated diesel</dt>
          <dd className="text-lg font-semibold tracking-tight">
            {formatLiters(estimate.liters)}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Moving</dt>
          <dd className="text-sm font-medium">
            {formatDuration(estimate.movingMs)}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Idle (engine on)</dt>
          <dd className="text-sm font-medium">
            {formatDuration(estimate.idleMs)}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Engine off</dt>
          <dd className="text-sm font-medium">
            {formatDuration(estimate.engineOffMs)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
