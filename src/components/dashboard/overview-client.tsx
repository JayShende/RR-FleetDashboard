"use client";

import { useEffect, useState } from "react";
import { AlertCircle, LoaderCircle } from "lucide-react";

import { FleetKpis } from "@/components/dashboard/fleet-kpis";
import { FuelSensorSummary } from "@/components/dashboard/fuel-sensor-summary";
import { MapShell } from "@/components/maps/map-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { formatRefreshTime } from "@/lib/display/metrics";
import { useFleetSnapshot } from "@/lib/swr/use-fleet-snapshot";

export function OverviewClient() {
  const [hasMounted, setHasMounted] = useState(false);
  const { data, error, isLoading, isValidating } = useFleetSnapshot();
  const [lastSuccessfulRefreshAt, setLastSuccessfulRefreshAt] = useState<
    number | null
  >(null);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (data) {
      setLastSuccessfulRefreshAt(Date.now());
    }
  }, [data]);

  const showInitialLoading = !hasMounted || (isLoading && !data);
  const lastRefreshLabel = formatRefreshTime(lastSuccessfulRefreshAt ?? undefined);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium">Refresh status</p>
          <p className="text-sm text-muted-foreground">
            Last successful refresh:{" "}
            <time
              dateTime={
                lastSuccessfulRefreshAt
                  ? new Date(lastSuccessfulRefreshAt).toISOString()
                  : undefined
              }
            >
              {showInitialLoading ? "Loading…" : lastRefreshLabel}
            </time>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasMounted && isValidating ? (
            <Badge variant="secondary" className="gap-1.5">
              <LoaderCircle aria-hidden="true" className="animate-spin" />
              Refreshing
            </Badge>
          ) : hasMounted && data ? (
            <Badge variant="outline">Up to date</Badge>
          ) : null}
        </div>
      </div>

      {hasMounted && error ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Fleet data unavailable</AlertTitle>
          <AlertDescription>
            {error instanceof Error
              ? error.message
              : "The fleet overview could not be loaded."}
          </AlertDescription>
        </Alert>
      ) : null}

      <FleetKpis snapshot={data} isLoading={showInitialLoading} />
      <MapShell isLoading={showInitialLoading} />
      <FuelSensorSummary snapshot={data} isLoading={showInitialLoading} />
    </div>
  );
}
