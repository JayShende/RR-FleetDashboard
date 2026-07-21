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
  FLEET_CLUSTER_COUNT_LAYER_ID,
  FLEET_CLUSTER_LAYER_ID,
  FLEET_MAP_CLUSTER_MAX_ZOOM,
  FLEET_MAP_CLUSTER_RADIUS,
  FLEET_MAP_SOURCE_ID,
  FLEET_MAP_STYLE,
  FLEET_MAP_VIEWPORT_HEIGHT_PX,
  FLEET_UNCLUSTERED_LAYER_ID,
} from "@/lib/maps/constants";
import {
  EMPTY_FLEET_GEOJSON,
  toFleetGeoJson,
  type FleetVehicleFeatureProperties,
} from "@/lib/maps/fleet-geojson";
import { buildStatusColorExpression } from "@/lib/maps/status-colors";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

import { FleetPopup } from "./fleet-popup";

import "mapbox-gl/dist/mapbox-gl.css";

const INTERACTIVE_LAYER_IDS = [
  FLEET_CLUSTER_LAYER_ID,
  FLEET_UNCLUSTERED_LAYER_ID,
] as const;

interface SelectedVehicle {
  properties: FleetVehicleFeatureProperties;
  longitude: number;
  latitude: number;
}

interface FleetMapProps {
  vehicles: FleetVehicleViewModel[];
  accessToken: string;
  onError?: (message: string) => void;
}

function getFeatureProperties(
  feature: { properties?: Record<string, unknown> | null },
): FleetVehicleFeatureProperties | null {
  const properties = feature.properties;

  if (
    !properties ||
    typeof properties.vehicleId !== "number" ||
    typeof properties.vehicleNumber !== "string" ||
    typeof properties.statusCategory !== "string" ||
    typeof properties.locationLabel !== "string"
  ) {
    return null;
  }

  return properties as unknown as FleetVehicleFeatureProperties;
}

export function FleetMap({ vehicles, accessToken, onError }: FleetMapProps) {
  const mapRef = useRef<MapRef>(null);
  const hasFitBoundsRef = useRef(false);
  const [selectedVehicle, setSelectedVehicle] = useState<SelectedVehicle | null>(
    null,
  );

  const geoJson = useMemo(() => toFleetGeoJson(vehicles), [vehicles]);
  const statusColorExpression = useMemo(
    () => buildStatusColorExpression(),
    [],
  );

  useEffect(() => {
    hasFitBoundsRef.current = false;
  }, [geoJson]);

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

    if (!map || geoJson.features.length === 0 || hasFitBoundsRef.current) {
      return;
    }

    const fitToFleet = () => {
      if (hasFitBoundsRef.current) {
        return;
      }

      const bounds = new mapboxgl.LngLatBounds();

      for (const feature of geoJson.features) {
        bounds.extend(feature.geometry.coordinates);
      }

      map.fitBounds(bounds, {
        padding: 48,
        maxZoom: 12,
        duration: 0,
      });
      hasFitBoundsRef.current = true;
    };

    if (map.isStyleLoaded()) {
      fitToFleet();
      return;
    }

    map.once("load", fitToFleet);

    return () => {
      map.off("load", fitToFleet);
    };
  }, [geoJson]);

  const handleMapClick = useCallback(
    async (event: MapMouseEvent) => {
      const feature = event.features?.[0];

      if (!feature) {
        setSelectedVehicle(null);
        return;
      }

      const clusterId = feature.properties?.cluster_id;

      if (clusterId !== undefined) {
        const map = mapRef.current?.getMap();
        const source = map?.getSource(FLEET_MAP_SOURCE_ID) as
          | mapboxgl.GeoJSONSource
          | undefined;

        if (!map || !source) {
          return;
        }

        try {
          const zoom = await new Promise<number>((resolve, reject) => {
            source.getClusterExpansionZoom(Number(clusterId), (error, zoomLevel) => {
              if (error || zoomLevel === undefined || zoomLevel === null) {
                reject(error ?? new Error("Unable to expand cluster."));
                return;
              }

              resolve(zoomLevel);
            });
          });
          map.easeTo({
            center: [event.lngLat.lng, event.lngLat.lat],
            zoom,
          });
        } catch {
          onError?.("Unable to expand the selected cluster.");
        }

        return;
      }

      const properties = getFeatureProperties(feature);

      if (!properties) {
        return;
      }

      setSelectedVehicle({
        properties,
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
      });
    },
    [onError],
  );

  const handleMapError = useCallback(
    (error: { message?: string }) => {
      onError?.(error.message ?? "The fleet map failed to load.");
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
      style={{ width: "100%", height: FLEET_MAP_VIEWPORT_HEIGHT_PX }}
      attributionControl={false}
    >
      <NavigationControl position="top-right" showCompass={false} />

      <Source
        id={FLEET_MAP_SOURCE_ID}
        type="geojson"
        data={geoJson.features.length > 0 ? geoJson : EMPTY_FLEET_GEOJSON}
        cluster
        clusterMaxZoom={FLEET_MAP_CLUSTER_MAX_ZOOM}
        clusterRadius={FLEET_MAP_CLUSTER_RADIUS}
      >
        <Layer
          id={FLEET_CLUSTER_LAYER_ID}
          type="circle"
          filter={["has", "point_count"]}
          paint={{
            "circle-color": [
              "step",
              ["get", "point_count"],
              "#93c5fd",
              10,
              "#60a5fa",
              30,
              "#2563eb",
            ],
            "circle-radius": [
              "step",
              ["get", "point_count"],
              18,
              10,
              24,
              30,
              30,
            ],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
          }}
        />
        <Layer
          id={FLEET_CLUSTER_COUNT_LAYER_ID}
          type="symbol"
          filter={["has", "point_count"]}
          layout={{
            "text-field": ["get", "point_count_abbreviated"],
            "text-size": 12,
            "text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
          }}
          paint={{
            "text-color": "#ffffff",
          }}
        />
        <Layer
          id={FLEET_UNCLUSTERED_LAYER_ID}
          type="circle"
          filter={["!", ["has", "point_count"]]}
          paint={{
            "circle-color": statusColorExpression as mapboxgl.ExpressionSpecification,
            "circle-radius": 8,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
          }}
        />
      </Source>

      {selectedVehicle ? (
        <Popup
          longitude={selectedVehicle.longitude}
          latitude={selectedVehicle.latitude}
          closeButton={false}
          closeOnClick={false}
          anchor="bottom"
          offset={12}
          onClose={() => setSelectedVehicle(null)}
        >
          <FleetPopup
            vehicle={selectedVehicle.properties}
            onClose={() => setSelectedVehicle(null)}
          />
        </Popup>
      ) : null}
    </Map>
  );
}
