"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  FleetLatestTripFetchError,
  fetchLatestTrip,
} from "@/lib/api/fleet-latest-trip";
import type {
  FleetVehicleViewModel,
  LatestTripSummaryViewModel,
  RoutePointViewModel,
} from "@/lib/fleetx/view-models";
import { createVisibilityInterval } from "@/lib/polling/visibility-interval";
import { LATEST_TRIP_REFRESH_INTERVAL_MS } from "@/lib/swr/config";
import {
  applyLatestTripRouteUpdate,
  getGreatestServerTime,
} from "@/lib/trips/merge-route-points";

export interface UseLatestTripResult {
  trip: LatestTripSummaryViewModel | undefined;
  routes: RoutePointViewModel[];
  liveData: FleetVehicleViewModel | undefined;
  timeAfter: number | undefined;
  isLoading: boolean;
  isValidating: boolean;
  error: FleetLatestTripFetchError | undefined;
  refresh: () => Promise<void>;
}

/**
 * Maintains merged latest-trip state for one selected truck.
 * Initial selection loads the full route; later refreshes use incremental timeAfter.
 */
export function useLatestTrip(
  vehicleId: number | null,
): UseLatestTripResult {
  const [trip, setTrip] = useState<LatestTripSummaryViewModel | undefined>();
  const [routes, setRoutes] = useState<RoutePointViewModel[]>([]);
  const [liveData, setLiveData] = useState<FleetVehicleViewModel | undefined>();
  const [error, setError] = useState<FleetLatestTripFetchError | undefined>();
  const [isLoading, setIsLoading] = useState(vehicleId !== null);
  const [isValidating, setIsValidating] = useState(false);

  const tripIdRef = useRef<string | undefined>(undefined);
  const routesRef = useRef<RoutePointViewModel[]>([]);
  const requestGenerationRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const trackedVehicleIdRef = useRef<number | null>(vehicleId);

  if (trackedVehicleIdRef.current !== vehicleId) {
    trackedVehicleIdRef.current = vehicleId;
    requestGenerationRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    tripIdRef.current = undefined;
    routesRef.current = [];
    setTrip(undefined);
    setRoutes([]);
    setLiveData(undefined);
    setError(undefined);
    setIsLoading(vehicleId !== null);
    setIsValidating(false);
  }

  const runFetch = useCallback(
    async (targetVehicleId: number, incremental: boolean) => {
      const generation = requestGenerationRef.current + 1;
      requestGenerationRef.current = generation;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (incremental) {
        setIsValidating(true);
      } else {
        setIsLoading(true);
      }

      try {
        const timeAfter = incremental
          ? getGreatestServerTime(routesRef.current)
          : undefined;
        const response = await fetchLatestTrip(
          targetVehicleId,
          timeAfter,
          controller.signal,
        );

        if (
          controller.signal.aborted ||
          generation !== requestGenerationRef.current
        ) {
          return;
        }

        setTrip(response.trip);
        setLiveData(response.liveData);
        setRoutes((previousRoutes) => {
          const nextRoutes = applyLatestTripRouteUpdate(
            previousRoutes,
            tripIdRef.current,
            response,
          );

          routesRef.current = nextRoutes;
          tripIdRef.current = response.trip.tripId;
          return nextRoutes;
        });
        setError(undefined);
      } catch (fetchError) {
        if (controller.signal.aborted) {
          return;
        }

        if (generation !== requestGenerationRef.current) {
          return;
        }

        setError(
          fetchError instanceof FleetLatestTripFetchError
            ? fetchError
            : new FleetLatestTripFetchError(
                fetchError instanceof Error
                  ? fetchError.message
                  : "Failed to load latest trip.",
              ),
        );
      } finally {
        if (generation === requestGenerationRef.current) {
          setIsLoading(false);
          setIsValidating(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (vehicleId === null) {
      return;
    }

    void runFetch(vehicleId, false);
  }, [vehicleId, runFetch]);

  useEffect(() => {
    if (vehicleId === null) {
      return;
    }

    const poller = createVisibilityInterval({
      intervalMs: LATEST_TRIP_REFRESH_INTERVAL_MS,
      onTick: () => {
        void runFetch(vehicleId, true);
      },
    });

    poller.start();

    const handleVisibilityChange = () => {
      poller.handleVisibilityChange();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      poller.stop();
    };
  }, [vehicleId, runFetch]);

  useEffect(
    () => () => {
      requestGenerationRef.current += 1;
      abortControllerRef.current?.abort();
    },
    [],
  );

  const refresh = useCallback(async () => {
    if (vehicleId === null) {
      return;
    }

    await runFetch(vehicleId, true);
  }, [runFetch, vehicleId]);

  return {
    trip,
    routes,
    liveData,
    timeAfter: getGreatestServerTime(routes),
    isLoading,
    isValidating,
    error,
    refresh,
  };
}
