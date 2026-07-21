import { hasValidCoordinates } from "@/lib/fleetx/location";
import type { PublicLocation } from "@/lib/fleetx/normalize/location";
import type { VehicleStatusCategory } from "@/lib/fleetx/normalize/status";
import type {
  FleetVehicleViewModel,
  LatestTripSummaryViewModel,
  RoutePointViewModel,
} from "@/lib/fleetx/view-models";

/** Operator-facing marker labels that avoid planned-route semantics. */
export const TRIP_MARKER_LABELS = {
  start: "Trip start",
  end: "Latest trip end",
  current: "Current live location",
} as const;

export type TripMarkerKind = keyof typeof TRIP_MARKER_LABELS;

export interface TripRoutePointFeatureProperties {
  pointIndex: number;
  type: string;
  speed: number;
  rawStatus: string;
  statusCategory: VehicleStatusCategory;
  timeStamp: string | null;
  serverTimeIso: string | null;
  locationLabel: string;
}

export interface TripMarkerFeatureProperties {
  markerKind: TripMarkerKind;
  label: string;
  locationLabel: string;
}

export interface TripGeoJsonPoint {
  type: "Point";
  coordinates: [number, number];
}

export interface TripGeoJsonLineString {
  type: "LineString";
  coordinates: [number, number][];
}

export interface TripRoutePointFeature {
  type: "Feature";
  geometry: TripGeoJsonPoint;
  properties: TripRoutePointFeatureProperties;
}

export interface TripMarkerFeature {
  type: "Feature";
  geometry: TripGeoJsonPoint;
  properties: TripMarkerFeatureProperties;
}

export interface TripRouteLineFeature {
  type: "Feature";
  geometry: TripGeoJsonLineString;
  properties: Record<string, never>;
}

export interface TripRoutePointFeatureCollection {
  type: "FeatureCollection";
  features: TripRoutePointFeature[];
}

export interface TripMarkerFeatureCollection {
  type: "FeatureCollection";
  features: TripMarkerFeature[];
}

export interface TripMapGeoJson {
  routeLine: TripRouteLineFeature | null;
  routePoints: TripRoutePointFeatureCollection;
  markers: TripMarkerFeatureCollection;
}

export const EMPTY_TRIP_ROUTE_POINTS: TripRoutePointFeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

export const EMPTY_TRIP_MARKERS: TripMarkerFeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

/** True when a normalized location has map-safe coordinates. */
export function isMappableLocation(location: PublicLocation): boolean {
  if (location.latitude === null || location.longitude === null) {
    return false;
  }

  return hasValidCoordinates({
    latitude: location.latitude,
    longitude: location.longitude,
  });
}

function toCoordinatePair(
  location: PublicLocation,
): [number, number] | null {
  if (!isMappableLocation(location)) {
    return null;
  }

  return [location.longitude as number, location.latitude as number];
}

function createMarkerFeature(
  markerKind: TripMarkerKind,
  location: PublicLocation,
): TripMarkerFeature | null {
  const coordinates = toCoordinatePair(location);

  if (!coordinates) {
    return null;
  }

  return {
    type: "Feature",
    geometry: {
      type: "Point",
      coordinates,
    },
    properties: {
      markerKind,
      label: TRIP_MARKER_LABELS[markerKind],
      locationLabel: location.label,
    },
  };
}

/**
 * Converts ordered route points to a travelled-path LineString.
 * Invalid coordinates are skipped without breaking the polyline order.
 */
export function toTripRouteLine(
  routes: RoutePointViewModel[],
): TripRouteLineFeature | null {
  const coordinates: [number, number][] = [];

  for (const point of routes) {
    const coordinate = toCoordinatePair(point.location);

    if (coordinate) {
      coordinates.push(coordinate);
    }
  }

  if (coordinates.length < 2) {
    return null;
  }

  return {
    type: "Feature",
    geometry: {
      type: "LineString",
      coordinates,
    },
    properties: {},
  };
}

/** Converts route points to clickable GeoJSON point features. */
export function toTripRoutePointsGeoJson(
  routes: RoutePointViewModel[],
): TripRoutePointFeatureCollection {
  const features: TripRoutePointFeature[] = [];

  routes.forEach((point, pointIndex) => {
    const coordinates = toCoordinatePair(point.location);

    if (!coordinates) {
      return;
    }

    features.push({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates,
      },
      properties: {
        pointIndex,
        type: point.type,
        speed: point.speed,
        rawStatus: point.rawStatus,
        statusCategory: point.statusCategory,
        timeStamp: point.timeStamp,
        serverTimeIso: point.serverTimeIso,
        locationLabel: point.location.label,
      },
    });
  });

  return {
    type: "FeatureCollection",
    features,
  };
}

/** Builds start, latest-trip end, and current live markers separately. */
export function toTripMarkersGeoJson(
  trip: LatestTripSummaryViewModel | undefined,
  liveData: FleetVehicleViewModel | undefined,
): TripMarkerFeatureCollection {
  const features: TripMarkerFeature[] = [];

  if (trip) {
    const startMarker = createMarkerFeature("start", trip.startLocation);
    const endMarker = createMarkerFeature("end", trip.endLocation);

    if (startMarker) {
      features.push(startMarker);
    }

    if (endMarker) {
      features.push(endMarker);
    }
  }

  if (liveData) {
    const currentMarker = createMarkerFeature("current", liveData.location);

    if (currentMarker) {
      features.push(currentMarker);
    }
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

/** Converts latest-trip data to map layers for path, points, and markers. */
export function toTripMapGeoJson(
  trip: LatestTripSummaryViewModel | undefined,
  routes: RoutePointViewModel[],
  liveData: FleetVehicleViewModel | undefined,
): TripMapGeoJson {
  return {
    routeLine: toTripRouteLine(routes),
    routePoints: toTripRoutePointsGeoJson(routes),
    markers: toTripMarkersGeoJson(trip, liveData),
  };
}

/** True when at least one travelled path segment or marker can be rendered. */
export function hasTripMapContent(geoJson: TripMapGeoJson): boolean {
  return (
    geoJson.routeLine !== null ||
    geoJson.markers.features.length > 0 ||
    geoJson.routePoints.features.length > 0
  );
}

/** Collects all valid map coordinates for initial bounds fitting. */
export function collectTripMapCoordinates(
  geoJson: TripMapGeoJson,
): [number, number][] {
  const coordinates: [number, number][] = [];

  if (geoJson.routeLine) {
    coordinates.push(...geoJson.routeLine.geometry.coordinates);
  }

  for (const feature of geoJson.routePoints.features) {
    coordinates.push(feature.geometry.coordinates);
  }

  for (const feature of geoJson.markers.features) {
    coordinates.push(feature.geometry.coordinates);
  }

  return coordinates;
}
