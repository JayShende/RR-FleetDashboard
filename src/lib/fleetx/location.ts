/**
 * Map placement and location display rules for Fleetx telemetry.
 *
 * Coordinates are the source of truth for map placement. Address strings are
 * optional reverse-geocoded display metadata and may be absent or approximate.
 *
 * @see context/api/fleetx-api.md — Address behavior and required client behavior
 */

/** Minimum latitude/longitude pair required for map rendering. */
export interface FleetxCoordinates {
  latitude: number;
  longitude: number;
}

/** Fleetx location with optional reverse-geocoded address. */
export interface FleetxLocation extends FleetxCoordinates {
  address?: string;
}

/** Mapbox-compatible coordinates derived only from Fleetx latitude/longitude. */
export interface MapCoordinates {
  lat: number;
  lng: number;
}

/**
 * Returns map marker coordinates from Fleetx latitude/longitude only.
 * Address strings must never influence map placement.
 */
export function getMapCoordinates(location: FleetxCoordinates): MapCoordinates {
  return {
    lat: location.latitude,
    lng: location.longitude,
  };
}

/**
 * Returns a human-readable location label.
 * Prefer Fleetx address when present; otherwise fall back to coordinates.
 */
export function getLocationLabel(location: FleetxLocation): string {
  const address = location.address?.trim();

  if (address) {
    return address;
  }

  return `${location.latitude}, ${location.longitude}`;
}

/** True when coordinates are finite numbers usable for map rendering. */
export function hasValidCoordinates(location: FleetxCoordinates): boolean {
  return (
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    !(location.latitude === 0 && location.longitude === 0)
  );
}
