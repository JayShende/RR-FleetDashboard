"use client";

import { useSyncExternalStore } from "react";
import { AlertCircle } from "lucide-react";

import { FleetKpis } from "@/components/dashboard/fleet-kpis";
import { FuelSensorSummary } from "@/components/dashboard/fuel-sensor-summary";
import { MapShell } from "@/components/maps/map-shell";
import { RefreshStatus } from "@/components/shared/refresh-status";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useFleetSnapshot } from "@/lib/swr/use-fleet-snapshot";

function useHasMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function OverviewClient() {
  const hasMounted = useHasMounted();
  const { data, error, isLoading, isValidating, lastSuccessfulRefreshAt } =
    useFleetSnapshot();

  const showInitialLoading = !hasMounted || (isLoading && !data);

  return (
    <div className="space-y-6">
      {hasMounted ? (
        <RefreshStatus
          isLoading={showInitialLoading}
          isValidating={isValidating}
          hasData={Boolean(data)}
          lastSuccessfulRefreshAt={lastSuccessfulRefreshAt}
        />
      ) : (
        <RefreshStatus isLoading hasData={false} />
      )}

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
