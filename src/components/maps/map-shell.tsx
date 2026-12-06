"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useState } from "react";
import { AlertCircle, MapPin } from "lucide-react";

import "mapbox-gl/dist/mapbox-gl.css";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { FleetStatusLegend } from "@/components/maps/fleet-status-legend";
import { isMappableVehicle } from "@/lib/maps/fleet-geojson";
import { FLEET_MAP_VIEWPORT_HEIGHT_PX } from "@/lib/maps/constants";
import { useFleetSnapshot } from "@/lib/swr/use-fleet-snapshot";

const FleetMap = dynamic(
  () => import("./fleet-map").then((module) => module.FleetMap),
  {
    ssr: false,
    loading: () => <MapViewportSkeleton />,
  },
);

function MapViewportSkeleton() {
  return (
    <Skeleton
      aria-hidden="true"
      className="w-full rounded-none"
      style={{ height: FLEET_MAP_VIEWPORT_HEIGHT_PX }}
    />
  );
}

function MapUnavailableFallback({ reason }: { reason: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 px-6 py-10 text-center"
      style={{ minHeight: FLEET_MAP_VIEWPORT_HEIGHT_PX }}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <MapPin aria-hidden="true" className="size-5 text-muted-foreground" />
      </div>
      <div className="max-w-md space-y-2">
        <p className="font-medium">Live fleet map unavailable</p>
        <p className="text-sm text-muted-foreground">{reason}</p>
      </div>
      <Link
        href="/fleet"
        className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
      >
        Open fleet explorer
      </Link>
    </div>
  );
}

interface MapShellProps {
  isLoading?: boolean;
}

export function MapShell({ isLoading = false }: MapShellProps) {
  const { data } = useFleetSnapshot();
  const [mapError, setMapError] = useState<string | null>(null);
  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();
  const vehicles = data?.vehicles ?? [];
  const mappableCount = vehicles.filter(isMappableVehicle).length;

  const handleMapError = useCallback((message: string) => {
    setMapError(message);
  }, []);

  const showNonMapAlert =
    !accessToken || Boolean(mapError);

  return (
    <section aria-labelledby="live-map-heading" className="overflow-hidden rounded-lg border border-border/70 bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="space-y-1">
          <h2 id="live-map-heading" className="text-sm font-medium">
            Live fleet map
          </h2>
          <p className="text-sm text-muted-foreground">
            Clustered vehicle locations from the current Fleetx snapshot.
          </p>
        </div>
        <Link
          href="/fleet"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Open fleet explorer
        </Link>
      </div>
      <div>
        {!accessToken ? (
          <MapUnavailableFallback reason="The Mapbox access token is not configured for this deployment." />
        ) : mapError ? (
          <MapUnavailableFallback reason={mapError} />
        ) : isLoading || !data ? (
          <div style={{ height: FLEET_MAP_VIEWPORT_HEIGHT_PX }}>
            <MapViewportSkeleton />
          </div>
        ) : (
          <div
            className="relative w-full"
            style={{ height: FLEET_MAP_VIEWPORT_HEIGHT_PX }}
          >
            <FleetMap
              vehicles={vehicles}
              accessToken={accessToken}
              onError={handleMapError}
            />
            <p className="absolute bottom-3 left-3 rounded-md bg-background/90 px-2 py-1 text-xs text-muted-foreground shadow-sm">
              {mappableCount.toLocaleString("en-IN")} vehicles with valid
              coordinates
              {vehicles.length > mappableCount
                ? ` · ${(vehicles.length - mappableCount).toLocaleString("en-IN")} skipped`
                : ""}
            </p>
          </div>
        )}

        {showNonMapAlert ? (
          <div className="border-t border-border/60 px-5 py-4">
            <Alert>
              <AlertCircle />
              <AlertTitle>Non-map fleet access</AlertTitle>
              <AlertDescription>
                Fleet operations remain available in the{" "}
                <Link href="/fleet" className="font-medium underline underline-offset-4">
                  fleet explorer
                </Link>
                .
              </AlertDescription>
            </Alert>
          </div>
        ) : (
          <div className="border-t border-border/60 px-5 py-4">
            <FleetStatusLegend />
          </div>
        )}
      </div>
    </section>
  );
}
