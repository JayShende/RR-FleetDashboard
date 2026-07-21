"use client";

import { useRef } from "react";
import useSWR from "swr";

import { FLEET_LIVE_KEY, fetchFleetLive } from "@/lib/api/fleet-live";
import { fleetSnapshotSwrConfig } from "@/lib/swr/config";

function trackLastSuccessfulRefresh(
  data: unknown,
  isLoading: boolean,
  isValidating: boolean,
  lastSuccessfulRefreshAtRef: { current: number | null },
  wasValidatingRef: { current: boolean },
) {
  if (!data) {
    return;
  }

  const validationCompleted = wasValidatingRef.current && !isValidating;
  const initialLoadCompleted = !isLoading && lastSuccessfulRefreshAtRef.current === null;

  if (validationCompleted || initialLoadCompleted) {
    lastSuccessfulRefreshAtRef.current = Date.now();
  }

  wasValidatingRef.current = isValidating;
}

/** Shared live-fleet resource for overview cards, map, and table. */
export function useFleetSnapshot() {
  const lastSuccessfulRefreshAtRef = useRef<number | null>(null);
  const wasValidatingRef = useRef(false);
  const response = useSWR(FLEET_LIVE_KEY, fetchFleetLive, fleetSnapshotSwrConfig);

  trackLastSuccessfulRefresh(
    response.data,
    response.isLoading,
    response.isValidating,
    lastSuccessfulRefreshAtRef,
    wasValidatingRef,
  );

  return {
    ...response,
    lastSuccessfulRefreshAt: lastSuccessfulRefreshAtRef.current,
  };
}

export { FLEET_LIVE_KEY, fetchFleetLive } from "@/lib/api/fleet-live";
