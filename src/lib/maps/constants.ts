/** Mapbox source and layer identifiers for the live fleet map. */
export const FLEET_MAP_SOURCE_ID = "fleet-vehicles";

export const FLEET_CLUSTER_LAYER_ID = "fleet-clusters";
export const FLEET_CLUSTER_COUNT_LAYER_ID = "fleet-cluster-count";
export const FLEET_UNCLUSTERED_LAYER_ID = "fleet-unclustered-point";

/** Cluster settings sized for roughly 338 vehicles. */
export const FLEET_MAP_CLUSTER_MAX_ZOOM = 14;
export const FLEET_MAP_CLUSTER_RADIUS = 50;

export const DEFAULT_FLEET_MAP_CENTER = {
  longitude: 78.9629,
  latitude: 20.5937,
  zoom: 4.5,
} as const;

export const FLEET_MAP_STYLE = "mapbox://styles/mapbox/light-v11";

/** Fixed viewport height so Mapbox can measure the canvas on first paint. */
export const FLEET_MAP_VIEWPORT_HEIGHT_PX = 420;

/** Mapbox source and layer identifiers for the latest-trip map. */
export const TRIP_MAP_ROUTE_LINE_SOURCE_ID = "trip-route-line";
export const TRIP_MAP_ROUTE_POINTS_SOURCE_ID = "trip-route-points";
export const TRIP_MAP_MARKERS_SOURCE_ID = "trip-markers";

export const TRIP_MAP_ROUTE_LINE_LAYER_ID = "trip-route-line-layer";
export const TRIP_MAP_ROUTE_POINTS_LAYER_ID = "trip-route-points-layer";
export const TRIP_MAP_MARKERS_LAYER_ID = "trip-markers-layer";

/** Fixed viewport height for the latest-trip map card. */
export const TRIP_MAP_VIEWPORT_HEIGHT_PX = 480;
