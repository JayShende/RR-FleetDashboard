"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import useSWR from "swr";
import { LoaderCircle, MapPin, Route } from "lucide-react";

import { usePageHeader } from "@/components/layout/page-header-context";
import { RouteTimeline } from "@/components/fleet/route-timeline";
import { TripMetrics } from "@/components/fleet/trip-metrics";
import { TripSummary } from "@/components/fleet/trip-summary";
import { TruckDeviceAttributes } from "@/components/fleet/truck-device-attributes";
import { TruckHeader } from "@/components/fleet/truck-header";
import { TruckIdentity } from "@/components/fleet/truck-identity";
import { TruckTelemetry } from "@/components/fleet/truck-telemetry";
import { TripMapLegend } from "@/components/maps/trip-map";
import { ApiError } from "@/components/shared/api-error";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLatestTrip, type UseLatestTripResult } from "@/hooks/use-latest-trip";
import { APPLICATION_ERROR_CODES } from "@/lib/api/client-error";
import {
  buildVehicleRefreshApiPath,
  fetchFocusedVehicle,
  resolveVehicleFromSnapshot,
} from "@/lib/fleet/selection";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";
import { hasTripMapContent, toTripMapGeoJson } from "@/lib/maps/trip-geojson";
import { TRIP_MAP_VIEWPORT_HEIGHT_PX } from "@/lib/maps/constants";
import { useFleetSnapshot } from "@/lib/swr/use-fleet-snapshot";
import Link from "next/link";

const TripMap = dynamic(
  () => import("@/components/maps/trip-map").then((module) => module.TripMap),
  {
    ssr: false,
    loading: () => <TripMapViewportSkeleton />,
  },
);

interface TruckDetailClientProps {
  vehicleId: number;
}

function TruckDetailSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

function TripMapViewportSkeleton() {
  return (
    <Skeleton
      aria-hidden="true"
      className="w-full rounded-none"
      style={{ height: TRIP_MAP_VIEWPORT_HEIGHT_PX }}
    />
  );
}

function TripMapUnavailable({ reason }: { reason: string }) {
  return (
    <div style={{ minHeight: TRIP_MAP_VIEWPORT_HEIGHT_PX }}>
      <EmptyState
        className="h-full rounded-none border-0"
        icon={<MapPin aria-hidden="true" className="size-5 text-muted-foreground" />}
        title="Latest-trip map unavailable"
        description={reason}
      />
    </div>
  );
}

interface LatestTripMapSectionProps {
  latestTrip: UseLatestTripResult;
}

function LatestTripMapSection({ latestTrip }: LatestTripMapSectionProps) {
  const {
    trip,
    routes,
    liveData,
    isLoading,
    isValidating,
    error,
    refresh,
  } = latestTrip;
  const [mapError, setMapError] = useState<string | null>(null);
  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();

  const handleMapError = useCallback((message: string) => {
    setMapError(message);
  }, []);

  const geoJson = useMemo(
    () => toTripMapGeoJson(trip, routes, liveData),
    [trip, routes, liveData],
  );
  const canRenderMap = hasTripMapContent(geoJson);

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">Latest-trip map</h3>
          <p className="text-sm text-muted-foreground">
            Travelled path with start, trip end, and live location markers.
          </p>
        </div>
        {isValidating ? (
          <Badge variant="secondary" className="gap-1.5">
            <LoaderCircle aria-hidden="true" className="animate-spin" />
            Updating route
          </Badge>
        ) : null}
      </div>

      {!accessToken ? (
        <TripMapUnavailable reason="The Mapbox access token is not configured for this deployment." />
      ) : mapError ? (
        <TripMapUnavailable reason={mapError} />
      ) : isLoading ? (
        <TripMapViewportSkeleton />
      ) : error?.code === APPLICATION_ERROR_CODES.noLatestData ? (
        <TripMapUnavailable reason="Fleetx has no latest trip data for this truck right now." />
      ) : error ? (
        <div className="border-b px-4 py-3">
          <ApiError
            error={error}
            title="Latest-trip map unavailable"
            onRetry={() => {
              void refresh();
            }}
          />
        </div>
      ) : !canRenderMap ? (
        <TripMapUnavailable reason="No valid coordinates are available for the latest trip or current live location." />
      ) : (
        <div
          className="relative w-full"
          style={{ height: TRIP_MAP_VIEWPORT_HEIGHT_PX }}
        >
          <TripMap
            trip={trip}
            routes={routes}
            liveData={liveData}
            accessToken={accessToken}
            fitBoundsKey={trip?.tripId}
            onError={handleMapError}
          />
        </div>
      )}

      {!isLoading && !error && canRenderMap && accessToken && !mapError ? (
        <div className="border-t px-4 py-3">
          <TripMapLegend
            routePointCount={geoJson.routePoints.features.length}
            markerCount={geoJson.markers.features.length}
          />
        </div>
      ) : null}
    </div>
  );
}

interface LatestTripDetailsSectionProps {
  latestTrip: UseLatestTripResult;
}

interface LatestTripSummarySectionProps extends LatestTripDetailsSectionProps {
  currentTotalOdometer?: number | null;
}

function LatestTripSummarySection({
  latestTrip,
  currentTotalOdometer,
}: LatestTripSummarySectionProps) {
  const { trip, routes, isLoading, isValidating, error, refresh } = latestTrip;

  if (isLoading) {
    return (
      <div className="grid gap-4" aria-hidden="true">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error?.code === APPLICATION_ERROR_CODES.noLatestData) {
    return (
      <EmptyState
        icon={<Route aria-hidden="true" className="size-5 text-muted-foreground" />}
        title="Latest trip unavailable"
        description="Fleetx has no latest trip data for this truck right now."
      />
    );
  }

  if (error && !trip) {
    return (
      <ApiError
        error={error}
        title="Latest trip details unavailable"
        onRetry={() => {
          void refresh();
        }}
      />
    );
  }

  if (!trip) {
    return null;
  }

  return (
    <div className="grid gap-4">
      {error ? (
        <ApiError
          error={error}
          title="Latest trip refresh failed"
          onRetry={() => {
            void refresh();
          }}
        />
      ) : null}
      {isValidating ? (
        <Badge variant="secondary" className="w-fit gap-1.5">
          <LoaderCircle aria-hidden="true" className="animate-spin" />
          Updating trip details
        </Badge>
      ) : null}
      <TripSummary trip={trip} />
      <TripMetrics
        trip={trip}
        routes={routes}
        currentTotalOdometer={currentTotalOdometer}
      />
    </div>
  );
}

function LatestTripTimelineSection({ latestTrip }: LatestTripDetailsSectionProps) {
  const { trip, routes, isLoading, error, refresh } = latestTrip;

  if (isLoading) {
    return <Skeleton className="h-96 w-full" aria-hidden="true" />;
  }

  if (error?.code === APPLICATION_ERROR_CODES.noLatestData) {
    return (
      <EmptyState
        icon={<Route aria-hidden="true" className="size-5 text-muted-foreground" />}
        title="Route timeline unavailable"
        description="Fleetx has no latest trip data for this truck right now."
      />
    );
  }

  if (error && !trip) {
    return (
      <ApiError
        error={error}
        title="Route timeline unavailable"
        onRetry={() => {
          void refresh();
        }}
      />
    );
  }

  if (!trip) {
    return null;
  }

  return <RouteTimeline routes={routes} />;
}

function TruckNotInSnapshot() {
  return (
    <EmptyState
      className="max-w-xl border bg-card"
      title="Truck not found"
      description="This truck is no longer present in the current Rahul Roadways fleet snapshot. The link may be stale."
      action={
        <Link href="/fleet" className={buttonVariants({ variant: "default" })}>
          Back to fleet explorer
        </Link>
      }
    />
  );
}

function useHasMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function TruckDetailClient({ vehicleId }: TruckDetailClientProps) {
  const hasMounted = useHasMounted();
  const { setPageHeader, clearPageHeader } = usePageHeader();
  const {
    data: snapshot,
    error: snapshotError,
    isLoading: isSnapshotLoading,
    mutate: mutateSnapshot,
  } = useFleetSnapshot();

  const selection = useMemo(
    () => resolveVehicleFromSnapshot(snapshot, vehicleId),
    [snapshot, vehicleId],
  );

  const snapshotVehicle =
    selection.kind === "found" ? selection.vehicle : undefined;
  const refreshApiPath = snapshotVehicle
    ? buildVehicleRefreshApiPath(snapshotVehicle.vehicleNumber)
    : null;

  const {
    data: focusedVehicle,
    error: focusedError,
    isLoading: isFocusedLoading,
    isValidating: isFocusedValidating,
    mutate: mutateFocused,
  } = useSWR(
    refreshApiPath,
    () => fetchFocusedVehicle(snapshotVehicle!.vehicleNumber),
    {
      refreshInterval: 0,
      revalidateOnFocus: false,
    },
  );

  const showInitialLoading =
    !hasMounted ||
    isSnapshotLoading ||
    selection.kind === "pending" ||
    (selection.kind === "found" && isFocusedLoading && !focusedVehicle);

  const activeVehicle: FleetVehicleViewModel | undefined =
    focusedVehicle ?? snapshotVehicle;
  const latestTrip = useLatestTrip(activeVehicle ? vehicleId : null);

  useEffect(() => {
    if (activeVehicle) {
      setPageHeader({
        title: activeVehicle.vehicleNumber,
        breadcrumbs: [
          { label: "Fleet", href: "/fleet" },
          { label: activeVehicle.vehicleNumber },
        ],
      });
    }

    return () => {
      clearPageHeader();
    };
  }, [activeVehicle, setPageHeader, clearPageHeader]);

  if (hasMounted && !isSnapshotLoading && selection.kind === "not-in-snapshot") {
    return (
      <section aria-label="Truck not found" className="min-w-0 space-y-4">
        <TruckNotInSnapshot />
      </section>
    );
  }

  return (
    <section aria-label="Truck detail" className="min-w-0 space-y-4">
      {hasMounted && isFocusedValidating ? (
        <Badge variant="secondary" className="w-fit gap-1.5">
          <LoaderCircle aria-hidden="true" className="animate-spin" />
          Refreshing truck data
        </Badge>
      ) : null}

      {hasMounted && snapshotError ? (
        <ApiError
          error={snapshotError}
          title="Fleet snapshot unavailable"
          fallbackDescription="The fleet snapshot could not be loaded."
          onRetry={() => {
            void mutateSnapshot();
          }}
        />
      ) : null}

      {hasMounted && focusedError ? (
        <ApiError
          error={focusedError}
          title="Focused truck refresh failed"
          fallbackDescription="The selected truck could not be refreshed."
          onRetry={() => {
            void mutateFocused();
          }}
        />
      ) : null}

      {showInitialLoading ? (
        <TruckDetailSkeleton />
      ) : activeVehicle ? (
        <Tabs defaultValue="overview" className="gap-4">
          <TabsList variant="line">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="telemetry">Telemetry</TabsTrigger>
            <TabsTrigger value="trip">Trip</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <TruckHeader vehicle={activeVehicle} />
            <TruckIdentity vehicle={activeVehicle} />
          </TabsContent>

          <TabsContent value="telemetry" className="space-y-4">
            <TruckTelemetry vehicle={activeVehicle} />
            <TruckDeviceAttributes attributes={activeVehicle.deviceAttributes} />
          </TabsContent>

          <TabsContent value="trip" className="space-y-4">
            <LatestTripMapSection latestTrip={latestTrip} />
            <LatestTripSummarySection
              latestTrip={latestTrip}
              currentTotalOdometer={activeVehicle.totalOdometer}
            />
          </TabsContent>

          <TabsContent value="timeline">
            <LatestTripTimelineSection latestTrip={latestTrip} />
          </TabsContent>
        </Tabs>
      ) : null}
    </section>
  );
}
