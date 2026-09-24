"use client";

import { useMemo, useState } from "react";
import { Gauge } from "lucide-react";

import { DieselEstimatePanel } from "@/components/fleet/diesel-estimate";
import { IstDateTimePicker } from "@/components/fleet/ist-datetime-picker";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatOdometerKm, UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";
import {
  formatIstDateTimeLocal,
  formatIstTimestamp,
  parseIstDateTimeLocal,
} from "@/lib/fleet-history/ist-datetime";
import { getOdometerTravelBetweenTimestamps } from "@/lib/fleet-history/odometer-lookup";
import type { SpeedSample } from "@/lib/diesel/consumption";
import type { FleetHistorySnapshot } from "@/lib/fleet-history/types";

interface HistoryOdometerLookupProps {
  snapshots: FleetHistorySnapshot[];
}

function speedSamplesBetween(
  snapshots: FleetHistorySnapshot[],
  startMs: number,
  endMs: number,
): SpeedSample[] {
  const samples: SpeedSample[] = [];

  for (const snapshot of snapshots) {
    const atMs = Date.parse(snapshot.capturedAt);

    if (!Number.isFinite(atMs) || atMs < startMs || atMs > endMs) {
      continue;
    }

    if (!Number.isFinite(snapshot.speed)) {
      continue;
    }

    samples.push({ atMs, speed: snapshot.speed });
  }

  return samples;
}

function defaultRange(snapshots: FleetHistorySnapshot[]): {
  start: string;
  end: string;
} {
  const times = snapshots
    .map((snapshot) => Date.parse(snapshot.capturedAt))
    .filter((value) => Number.isFinite(value))
    .sort((left, right) => left - right);

  const first = times[0];
  const last = times[times.length - 1] ?? first;

  return {
    start: first ? formatIstDateTimeLocal(new Date(first)) ?? "" : "",
    end: last ? formatIstDateTimeLocal(new Date(last)) ?? "" : "",
  };
}

export function HistoryOdometerLookup({ snapshots }: HistoryOdometerLookupProps) {
  const defaults = useMemo(() => defaultRange(snapshots), [snapshots]);
  const [startValue, setStartValue] = useState(defaults.start);
  const [endValue, setEndValue] = useState(defaults.end);

  const startMs = parseIstDateTimeLocal(startValue);
  const endMs = parseIstDateTimeLocal(endValue);
  const rangeReversed =
    startMs !== null && endMs !== null && endMs < startMs;
  const result =
    startMs === null || endMs === null || rangeReversed
      ? null
      : getOdometerTravelBetweenTimestamps(snapshots, startMs, endMs);

  const hasAnyOdometer = snapshots.some(
    (snapshot) => typeof snapshot.totalOdometer === "number",
  );

  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <div className="space-y-1 border-b px-4 py-3">
        <h3 className="text-sm font-medium">Odometer between timestamps</h3>
        <p className="text-sm text-muted-foreground">
          Times are India Standard Time. Each timestamp uses the nearest snapshot
          in this loaded file.
        </p>
      </div>

      {!hasAnyOdometer ? (
        <EmptyState
          className="border-0"
          icon={<Gauge aria-hidden="true" className="size-5 text-muted-foreground" />}
          title="Odometer not in this file"
          description="This day file has GPS snapshots but no total odometer readings, so kilometers traveled cannot be calculated."
        />
      ) : (
        <div className="space-y-4 p-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <IstDateTimePicker
              id="history-odometer-start"
              heading="Start (IST)"
              value={startValue}
              onChange={setStartValue}
            />
            <IstDateTimePicker
              id="history-odometer-end"
              heading="End (IST)"
              value={endValue}
              onChange={setEndValue}
            />
          </div>

          {rangeReversed ? (
            <Alert variant="destructive">
              <AlertDescription>
                End timestamp must be the same as or after the start timestamp.
              </AlertDescription>
            </Alert>
          ) : null}

          {startMs === null || endMs === null ? (
            <p className="text-sm text-muted-foreground">
              Select both a start and an end timestamp.
            </p>
          ) : null}

          {!rangeReversed && startMs !== null && endMs !== null && !result ? (
            <p className="text-sm text-muted-foreground">
              No snapshots in this file could be matched to those timestamps.
            </p>
          ) : null}

          {result ? (
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">
                  Nearest start snapshot (IST)
                </dt>
                <dd className="text-sm font-medium">
                  {formatIstTimestamp(result.start.snapshot.capturedAt) ??
                    UNAVAILABLE_METRIC_LABEL}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">Start odometer</dt>
                <dd className="text-sm font-medium">
                  {formatOdometerKm(result.start.totalOdometer)}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">
                  Nearest end snapshot (IST)
                </dt>
                <dd className="text-sm font-medium">
                  {formatIstTimestamp(result.end.snapshot.capturedAt) ??
                    UNAVAILABLE_METRIC_LABEL}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">End odometer</dt>
                <dd className="text-sm font-medium">
                  {formatOdometerKm(result.end.totalOdometer)}
                </dd>
              </div>
              <div className="space-y-1 sm:col-span-2 lg:col-span-4">
                <dt className="text-xs text-muted-foreground">
                  Kilometers traveled
                </dt>
                <dd className="text-lg font-semibold tracking-tight">
                  {formatOdometerKm(result.kilometers)}
                </dd>
              </div>
            </dl>
          ) : null}

          {result ? (
            <DieselEstimatePanel
              idPrefix="history-diesel"
              kilometers={result.kilometers}
              samples={speedSamplesBetween(
                snapshots,
                result.start.capturedAtMs,
                result.end.capturedAtMs,
              )}
            />
          ) : null}
        </div>
      )}
    </section>
  );
}
