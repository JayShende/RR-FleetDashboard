"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import useSWR from "swr";
import { AlertCircle, ArrowLeft, LoaderCircle, MapPin } from "lucide-react";

import { RouteTimeline } from "@/components/fleet/route-timeline";
import { TripMetrics } from "@/components/fleet/trip-metrics";
import { TripSummary } from "@/components/fleet/trip-summary";
import { TruckDeviceAttributes } from "@/components/fleet/truck-device-attributes";
import { TruckHeader } from "@/components/fleet/truck-header";
import { TruckIdentity } from "@/components/fleet/truck-identity";
import { TruckTelemetry } from "@/components/fleet/truck-telemetry";
import { TripMapLegend } from "@/components/maps/trip-map";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLatestTrip, type UseLatestTripResult } from "@/hooks/use-latest-trip";
import {
  buildVehicleRefreshApiPath,
  fetchFocusedVehicle,
  resolveVehicleFromSnapshot,
} from "@/lib/fleet/selection";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";
import { hasTripMapContent, toTripMapGeoJson } from "@/lib/maps/trip-geojson";
import {
  TRIP_MAP_VIEWPORT_HEIGHT_PX,
} from "@/lib/maps/constants";
import { useFleetSnapshot } from "@/lib/swr/use-fleet-snapshot";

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
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-32 w-full max-w-2xl" />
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
    <div
      className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center"
      style={{ minHeight: TRIP_MAP_VIEWPORT_HEIGHT_PX }}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <MapPin aria-hidden="true" className="size-5 text-muted-foreground" />
      </div>
      <div className="max-w-md space-y-2">
        <p className="font-medium">Latest-trip map unavailable</p>
        <p className="text-sm text-muted-foreground">{reason}</p>
      </div>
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
    <Card className="overflow-hidden">
      <CardHeader className="border-b">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>Latest-trip map</CardTitle>
            <CardDescription>
              Travelled path from Fleetx route points with separate start, latest
              trip end, and current live location markers.
            </CardDescription>
          </div>
          {isValidating ? (
            <Badge variant="secondary" className="gap-1.5">
              <LoaderCircle aria-hidden="true" className="animate-spin" />
              Updating route
            </Badge>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-0 p-0">
        {!accessToken ? (
          <TripMapUnavailable reason="The Mapbox access token is not configured for this deployment." />
        ) : mapError ? (
          <TripMapUnavailable reason={mapError} />
        ) : isLoading ? (
          <TripMapViewportSkeleton />
        ) : error?.code === "NO_LATEST_DATA" ? (
          <TripMapUnavailable reason="Fleetx has no latest trip data for this truck right now." />
        ) : error ? (
          <div className="border-b px-4 py-3">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Latest-trip map unavailable</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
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
      </CardContent>
    </Card>
  );
}

function LatestTripUnavailable({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  );
}

interface LatestTripDetailsSectionProps {
  latestTrip: UseLatestTripResult;
}

function LatestTripDetailsSection({ latestTrip }: LatestTripDetailsSectionProps) {
  const { trip, routes, isLoading, isValidating, error } = latestTrip;

  if (isLoading) {
    return (
      <div className="grid max-w-3xl gap-4" aria-hidden="true">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error?.code === "NO_LATEST_DATA") {
    return (
      <LatestTripUnavailable
        title="Latest trip unavailable"
        description="Fleetx has no latest trip data for this truck right now."
      />
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Latest trip details unavailable</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }

  if (!trip) {
    return null;
  }

  return (
    <div className="grid max-w-3xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Reported Fleetx summary and route-point timeline for the current latest
          trip.
        </p>
        {isValidating ? (
          <Badge variant="secondary" className="gap-1.5">
            <LoaderCircle aria-hidden="true" className="animate-spin" />
            Updating trip details
          </Badge>
        ) : null}
      </div>
      <TripSummary trip={trip} />
      <TripMetrics trip={trip} />
      <RouteTimeline routes={routes} />
    </div>
  );
}

function TruckNotInSnapshot() {
  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Truck not found</CardTitle>
        <CardDescription>
          This truck is no longer present in the current Rahul Roadways fleet
          snapshot. The link may be stale.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/fleet" className={buttonVariants({ variant: "default" })}>
          Back to fleet explorer
        </Link>
      </CardContent>
    </Card>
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
  const {
    data: snapshot,
    error: snapshotError,
    isLoading: isSnapshotLoading,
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
  } = useSWR(
    refreshApiPath,
    () => fetchFocusedVehicle(snapshotVehicle!.vehicleNumber),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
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

  if (hasMounted && !isSnapshotLoading && selection.kind === "not-in-snapshot") {
    return (
      <section aria-labelledby="truck-not-found-heading" className="min-w-0 space-y-4">
        <TruckNotInSnapshot />
      </section>
    );
  }

  return (
    <section aria-labelledby="truck-detail-heading" className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/fleet" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ArrowLeft aria-hidden="true" />
          Fleet explorer
        </Link>
        {hasMounted && isFocusedValidating ? (
          <Badge variant="secondary" className="gap-1.5">
            <LoaderCircle aria-hidden="true" className="animate-spin" />
            Refreshing truck data
          </Badge>
        ) : null}
      </div>

      {hasMounted && snapshotError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Fleet snapshot unavailable</AlertTitle>
          <AlertDescription>
            {snapshotError instanceof Error
              ? snapshotError.message
              : "The fleet snapshot could not be loaded."}
          </AlertDescription>
        </Alert>
      ) : null}

      {hasMounted && focusedError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Focused truck refresh failed</AlertTitle>
          <AlertDescription>
            {focusedError instanceof Error
              ? focusedError.message
              : "The selected truck could not be refreshed."}
          </AlertDescription>
        </Alert>
      ) : null}

      {showInitialLoading ? (
        <TruckDetailSkeleton />
      ) : activeVehicle ? (
        <div className="grid gap-4">
          <div className="grid max-w-3xl gap-4">
            <TruckHeader vehicle={activeVehicle} />
            <TruckIdentity vehicle={activeVehicle} />
            <TruckTelemetry vehicle={activeVehicle} />
            <TruckDeviceAttributes attributes={activeVehicle.deviceAttributes} />
          </div>
          <LatestTripMapSection latestTrip={latestTrip} />
          <LatestTripDetailsSection latestTrip={latestTrip} />
        </div>
      ) : null}
    </section>
  );
}
