"use client";

import { useSyncExternalStore } from "react";

import { FleetKpis } from "@/components/dashboard/fleet-kpis";
import { FuelSensorSummary } from "@/components/dashboard/fuel-sensor-summary";
import { MapShell } from "@/components/maps/map-shell";
import { ApiError } from "@/components/shared/api-error";
import { RefreshStatus } from "@/components/shared/refresh-status";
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
  const {
    data,
    error,
    isLoading,
    isValidating,
    lastSuccessfulRefreshAt,
    mutate,
  } = useFleetSnapshot();

  const showInitialLoading = !hasMounted || (isLoading && !data);

  return (
    <div className="space-y-10">
      {hasMounted ? (
        <RefreshStatus
          isLoading={showInitialLoading}
          isValidating={isValidating}
          hasData={Boolean(data)}
          error={error}
          lastSuccessfulRefreshAt={lastSuccessfulRefreshAt}
        />
      ) : (
        <RefreshStatus isLoading hasData={false} />
      )}

      {hasMounted && error ? (
        <ApiError
          error={error}
          title="Fleet data unavailable"
          fallbackDescription="The fleet overview could not be loaded."
          onRetry={() => {
            void mutate();
          }}
        />
      ) : null}

      <FleetKpis snapshot={data} isLoading={showInitialLoading} />
      <MapShell isLoading={showInitialLoading} />
      <FuelSensorSummary snapshot={data} isLoading={showInitialLoading} />
    </div>
  );
}
