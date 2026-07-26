"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { Check, History, MapPin, Route, Upload } from "lucide-react";

import { HistoryUpload } from "@/components/fleet/history-upload";
import { RouteTimeline } from "@/components/fleet/route-timeline";
import { TripMapLegend } from "@/components/maps/trip-map";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatTelemetryTimestamp } from "@/lib/display/telemetry";
import {
  assertSingleVehicleUpload,
  isFleetHistoryUploadError,
  parseFleetHistoryUpload,
} from "@/lib/fleet-history/parse-upload";
import { fleetHistorySnapshotsToRoutePoints } from "@/lib/fleet-history/to-route-points";
import {
  fleetHistorySnapshotsToTripSummary,
  getFleetHistoryUploadMetadata,
} from "@/lib/fleet-history/to-trip-summary";
import { hasTripMapContent, toTripMapGeoJson } from "@/lib/maps/trip-geojson";
import { TRIP_MAP_VIEWPORT_HEIGHT_PX } from "@/lib/maps/constants";
import { cn } from "@/lib/utils";

const TripMap = dynamic(
  () => import("@/components/maps/trip-map").then((module) => module.TripMap),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="w-full animate-pulse bg-muted"
        style={{ height: TRIP_MAP_VIEWPORT_HEIGHT_PX }}
      />
    ),
  },
);

const WIZARD_STEPS = [
  { id: "upload", label: "Upload", icon: Upload },
  { id: "review", label: "Review", icon: History },
  { id: "visualize", label: "Visualize", icon: MapPin },
] as const;

function WizardSteps({ currentStep }: { currentStep: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {WIZARD_STEPS.map((step, index) => {
        const Icon = step.icon;
        const isComplete = index < currentStep;
        const isCurrent = index === currentStep;

        return (
          <li key={step.id}>
            <div
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
                isCurrent && "border-primary bg-primary/5 text-foreground",
                isComplete && "border-transparent bg-muted text-foreground",
                !isCurrent && !isComplete && "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full text-xs",
                  isCurrent && "bg-primary text-primary-foreground",
                  isComplete && "bg-foreground text-background",
                  !isCurrent && !isComplete && "bg-muted-foreground/20",
                )}
              >
                {isComplete ? (
                  <Check aria-hidden="true" className="size-3" />
                ) : (
                  index + 1
                )}
              </span>
              <Icon aria-hidden="true" className="size-3.5" />
              <span className="font-medium">{step.label}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function TripMapUnavailable({ reason }: { reason: string }) {
  return (
    <div style={{ minHeight: TRIP_MAP_VIEWPORT_HEIGHT_PX }}>
      <EmptyState
        className="h-full rounded-none border-0"
        icon={<MapPin aria-hidden="true" className="size-5 text-muted-foreground" />}
        title="History map unavailable"
        description={reason}
      />
    </div>
  );
}

export function HistoryVisualizerClient() {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<
    ReturnType<typeof parseFleetHistoryUpload> | null
  >(null);

  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();
  const currentStep = snapshots ? 2 : 0;

  const handleContentLoaded = useCallback((sourceName: string, content: string) => {
    setMapError(null);

    try {
      const parsed = assertSingleVehicleUpload(
        parseFleetHistoryUpload(sourceName, content),
      );

      setUploadError(null);
      setFileName(sourceName === "pasted.json" ? "Pasted JSON" : sourceName);
      setSnapshots(parsed);
    } catch (error) {
      setSnapshots(null);
      setFileName(sourceName === "pasted.json" ? "Pasted JSON" : sourceName);

      if (isFleetHistoryUploadError(error)) {
        setUploadError(error.message);
        return;
      }

      setUploadError("Unable to read the fleet history JSON.");
    }
  }, []);

  const routes = useMemo(
    () => (snapshots ? fleetHistorySnapshotsToRoutePoints(snapshots) : []),
    [snapshots],
  );
  const trip = useMemo(
    () => (snapshots ? fleetHistorySnapshotsToTripSummary(snapshots) : undefined),
    [snapshots],
  );
  const metadata = useMemo(
    () => (snapshots ? getFleetHistoryUploadMetadata(snapshots) : null),
    [snapshots],
  );
  const geoJson = useMemo(
    () => toTripMapGeoJson(trip, routes, undefined),
    [trip, routes],
  );
  const canRenderMap = hasTripMapContent(geoJson);

  const handleMapError = useCallback((message: string) => {
    setMapError(message);
  }, []);

  return (
    <div className="space-y-6">
      <WizardSteps currentStep={currentStep} />

      <HistoryUpload onContentLoaded={handleContentLoaded} />

      {uploadError ? (
        <Alert variant="destructive">
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      ) : null}

      {!snapshots ? (
        <EmptyState
          icon={<History aria-hidden="true" className="size-5 text-muted-foreground" />}
          title="No file loaded yet"
          description="Complete step 1 by uploading or pasting a captured day file to continue."
        />
      ) : (
        <>
          <section className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-medium">Trip metadata</h3>
              <p className="text-sm text-muted-foreground">
                Review the parsed vehicle details before exploring the replay.
              </p>
            </div>
            <Separator />
            <div className="flex flex-wrap items-start justify-between gap-3 py-1">
              <div className="space-y-1">
                <p className="text-lg font-semibold tracking-tight">
                  {metadata?.vehicleNumber}
                </p>
                <p className="text-sm text-muted-foreground">
                  {metadata?.snapshotCount} snapshots
                  {fileName ? ` from ${fileName}` : ""}
                </p>
              </div>
              <Badge variant="secondary">Captured history</Badge>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">Vehicle ID</dt>
                <dd className="text-sm font-medium">{metadata?.vehicleId}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">Driver</dt>
                <dd className="text-sm font-medium">
                  {metadata?.driverName || "Unavailable"}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">Last telemetry</dt>
                <dd className="text-sm font-medium">
                  {formatTelemetryTimestamp(metadata?.lastUpdatedAt ?? null)}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs text-muted-foreground">Route points</dt>
                <dd className="text-sm font-medium">{routes.length}</dd>
              </div>
            </dl>
          </section>

          <section className="overflow-hidden rounded-lg border bg-card">
            <div className="space-y-1 border-b px-4 py-3">
              <h3 className="text-sm font-medium">Travelled path</h3>
              <p className="text-sm text-muted-foreground">
                Historical snapshots rendered on the map.
              </p>
            </div>
            {!accessToken ? (
              <TripMapUnavailable reason="The Mapbox access token is not configured for this deployment." />
            ) : mapError ? (
              <TripMapUnavailable reason={mapError} />
            ) : !canRenderMap ? (
              <TripMapUnavailable reason="No valid coordinates were found in the uploaded file." />
            ) : (
              <div
                className="relative w-full"
                style={{ height: TRIP_MAP_VIEWPORT_HEIGHT_PX }}
              >
                <TripMap
                  trip={trip}
                  routes={routes}
                  liveData={undefined}
                  accessToken={accessToken}
                  fitBoundsKey={trip?.tripId}
                  onError={handleMapError}
                />
              </div>
            )}

            {canRenderMap && accessToken && !mapError ? (
              <div className="border-t px-4 py-3">
                <TripMapLegend
                  routePointCount={geoJson.routePoints.features.length}
                  markerCount={geoJson.markers.features.length}
                />
              </div>
            ) : null}
          </section>

          <section className="overflow-hidden rounded-lg border bg-card">
            <div className="space-y-1 border-b px-4 py-3">
              <h3 className="text-sm font-medium">Route timeline</h3>
              <p className="text-sm text-muted-foreground">
                Capture times, speeds, statuses, and coordinates from the file.
              </p>
            </div>
            {routes.length > 0 ? (
              <RouteTimeline routes={routes} />
            ) : (
              <EmptyState
                className="border-0"
                icon={<Route aria-hidden="true" className="size-5 text-muted-foreground" />}
                title="No route points"
                description="The uploaded file did not contain any valid snapshots."
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
