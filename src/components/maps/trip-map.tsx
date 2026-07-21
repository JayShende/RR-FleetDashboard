"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import Map, {
  Layer,
  NavigationControl,
  Popup,
  Source,
  type MapMouseEvent,
  type MapRef,
} from "react-map-gl/mapbox";

import {
  DEFAULT_FLEET_MAP_CENTER,
  FLEET_MAP_STYLE,
  TRIP_MAP_MARKERS_LAYER_ID,
  TRIP_MAP_MARKERS_SOURCE_ID,
  TRIP_MAP_ROUTE_LINE_LAYER_ID,
  TRIP_MAP_ROUTE_LINE_SOURCE_ID,
  TRIP_MAP_ROUTE_POINTS_LAYER_ID,
  TRIP_MAP_ROUTE_POINTS_SOURCE_ID,
  TRIP_MAP_VIEWPORT_HEIGHT_PX,
} from "@/lib/maps/constants";
import { buildStatusColorExpression } from "@/lib/maps/status-colors";
import {
  collectTripMapCoordinates,
  EMPTY_TRIP_MARKERS,
  EMPTY_TRIP_ROUTE_POINTS,
  hasTripMapContent,
  toTripMapGeoJson,
  type TripRoutePointFeatureProperties,
} from "@/lib/maps/trip-geojson";
import type {
  FleetVehicleViewModel,
  LatestTripSummaryViewModel,
  RoutePointViewModel,
} from "@/lib/fleetx/view-models";

import { TripMarkerPopup } from "./trip-marker-popup";

import "mapbox-gl/dist/mapbox-gl.css";

const INTERACTIVE_LAYER_IDS = [TRIP_MAP_ROUTE_POINTS_LAYER_ID] as const;

const TRIP_MARKER_COLORS = {
  start: "#16a34a",
  end: "#ea580c",
  current: "#2563eb",
} as const;

interface SelectedRoutePoint {
  properties: TripRoutePointFeatureProperties;
  longitude: number;
  latitude: number;
}

interface TripMapProps {
  trip: LatestTripSummaryViewModel | undefined;
  routes: RoutePointViewModel[];
  liveData: FleetVehicleViewModel | undefined;
  accessToken: string;
  fitBoundsKey: string | undefined;
  onError?: (message: string) => void;
}

function getRoutePointProperties(
  feature: { properties?: Record<string, unknown> | null },
): TripRoutePointFeatureProperties | null {
  const properties = feature.properties;

  if (
    !properties ||
    typeof properties.pointIndex !== "number" ||
    typeof properties.type !== "string" ||
    typeof properties.speed !== "number" ||
    typeof properties.rawStatus !== "string" ||
    typeof properties.statusCategory !== "string" ||
    typeof properties.locationLabel !== "string"
  ) {
    return null;
  }

  return properties as unknown as TripRoutePointFeatureProperties;
}

export function TripMap({
  trip,
  routes,
  liveData,
  accessToken,
  fitBoundsKey,
  onError,
}: TripMapProps) {
  const mapRef = useRef<MapRef>(null);
  const hasFitBoundsRef = useRef(false);
  const [selectedRoutePoint, setSelectedRoutePoint] =
    useState<SelectedRoutePoint | null>(null);

  const geoJson = useMemo(
    () => toTripMapGeoJson(trip, routes, liveData),
    [trip, routes, liveData],
  );
  const statusColorExpression = useMemo(
    () => buildStatusColorExpression(),
    [],
  );
  const mapHasContent = hasTripMapContent(geoJson);

  useEffect(() => {
    hasFitBoundsRef.current = false;
  }, [fitBoundsKey]);

  useEffect(() => {
    const map = mapRef.current?.getMap();

    if (!map) {
      return;
    }

    const resizeMap = () => {
      map.resize();
    };

    resizeMap();

    const container = map.getContainer().parentElement;

    if (!container) {
      return;
    }

    const observer = new ResizeObserver(resizeMap);
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current?.getMap();

    if (!map || !mapHasContent || hasFitBoundsRef.current) {
      return;
    }

    const fitToTrip = () => {
      if (hasFitBoundsRef.current) {
        return;
      }

      const coordinates = collectTripMapCoordinates(geoJson);

      if (coordinates.length === 0) {
        return;
      }

      if (coordinates.length === 1) {
        map.easeTo({
          center: coordinates[0],
          zoom: 12,
          duration: 0,
        });
        hasFitBoundsRef.current = true;
        return;
      }

      const bounds = coordinates.reduce(
        (nextBounds, coordinate) => nextBounds.extend(coordinate),
        new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]),
      );

      map.fitBounds(bounds, {
        padding: 56,
        maxZoom: 14,
        duration: 0,
      });
      hasFitBoundsRef.current = true;
    };

    if (map.isStyleLoaded()) {
      fitToTrip();
      return;
    }

    map.once("load", fitToTrip);

    return () => {
      map.off("load", fitToTrip);
    };
  }, [geoJson, mapHasContent]);

  const handleMapClick = useCallback((event: MapMouseEvent) => {
    const feature = event.features?.[0];

    if (!feature) {
      setSelectedRoutePoint(null);
      return;
    }

    const properties = getRoutePointProperties(feature);

    if (!properties) {
      return;
    }

    setSelectedRoutePoint({
      properties,
      longitude: event.lngLat.lng,
      latitude: event.lngLat.lat,
    });
  }, []);

  const handleMapError = useCallback(
    (error: { message?: string }) => {
      onError?.(error.message ?? "The latest-trip map failed to load.");
    },
    [onError],
  );

  const handleMapLoad = useCallback(() => {
    mapRef.current?.getMap()?.resize();
  }, []);

  return (
    <Map
      ref={mapRef}
      mapboxAccessToken={accessToken}
      mapStyle={FLEET_MAP_STYLE}
      initialViewState={DEFAULT_FLEET_MAP_CENTER}
      projection="mercator"
      interactiveLayerIds={[...INTERACTIVE_LAYER_IDS]}
      onClick={handleMapClick}
      onLoad={handleMapLoad}
      onError={(event) => handleMapError(event.error)}
      style={{ width: "100%", height: TRIP_MAP_VIEWPORT_HEIGHT_PX }}
      attributionControl={false}
    >
      <NavigationControl position="top-right" showCompass={false} />

      {geoJson.routeLine ? (
        <Source
          id={TRIP_MAP_ROUTE_LINE_SOURCE_ID}
          type="geojson"
          data={geoJson.routeLine}
        >
          <Layer
            id={TRIP_MAP_ROUTE_LINE_LAYER_ID}
            type="line"
            paint={{
              "line-color": "#6366f1",
              "line-width": 4,
              "line-opacity": 0.85,
            }}
            layout={{
              "line-cap": "round",
              "line-join": "round",
            }}
          />
        </Source>
      ) : null}

      <Source
        id={TRIP_MAP_ROUTE_POINTS_SOURCE_ID}
        type="geojson"
        data={
          geoJson.routePoints.features.length > 0
            ? geoJson.routePoints
            : EMPTY_TRIP_ROUTE_POINTS
        }
      >
        <Layer
          id={TRIP_MAP_ROUTE_POINTS_LAYER_ID}
          type="circle"
          paint={{
            "circle-color": statusColorExpression as mapboxgl.ExpressionSpecification,
            "circle-radius": 5,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.5,
            "circle-opacity": 0.9,
          }}
        />
      </Source>

      <Source
        id={TRIP_MAP_MARKERS_SOURCE_ID}
        type="geojson"
        data={
          geoJson.markers.features.length > 0
            ? geoJson.markers
            : EMPTY_TRIP_MARKERS
        }
      >
        <Layer
          id={TRIP_MAP_MARKERS_LAYER_ID}
          type="circle"
          paint={{
            "circle-color": [
              "match",
              ["get", "markerKind"],
              "start",
              TRIP_MARKER_COLORS.start,
              "end",
              TRIP_MARKER_COLORS.end,
              "current",
              TRIP_MARKER_COLORS.current,
              "#737373",
            ],
            "circle-radius": [
              "match",
              ["get", "markerKind"],
              "current",
              11,
              "start",
              10,
              "end",
              9,
              8,
            ],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": [
              "match",
              ["get", "markerKind"],
              "current",
              3,
              2,
            ],
          }}
        />
      </Source>

      {selectedRoutePoint ? (
        <Popup
          longitude={selectedRoutePoint.longitude}
          latitude={selectedRoutePoint.latitude}
          closeButton={false}
          closeOnClick={false}
          anchor="bottom"
          offset={12}
          onClose={() => setSelectedRoutePoint(null)}
        >
          <TripMarkerPopup
            point={selectedRoutePoint.properties}
            onClose={() => setSelectedRoutePoint(null)}
          />
        </Popup>
      ) : null}
    </Map>
  );
}

interface TripMapLegendProps {
  routePointCount: number;
  markerCount: number;
}

export function TripMapLegend({
  routePointCount,
  markerCount,
}: TripMapLegendProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="inline-block size-2.5 rounded-full"
          style={{ backgroundColor: TRIP_MARKER_COLORS.start }}
        />
        Trip start
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="inline-block size-2.5 rounded-full"
          style={{ backgroundColor: TRIP_MARKER_COLORS.end }}
        />
        Latest trip end
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="inline-block size-3 rounded-full border-2 border-background"
          style={{ backgroundColor: TRIP_MARKER_COLORS.current }}
        />
        Current live location
      </span>
      <span>
        {routePointCount.toLocaleString("en-IN")} route points ·{" "}
        {markerCount.toLocaleString("en-IN")} markers
      </span>
    </div>
  );
}
