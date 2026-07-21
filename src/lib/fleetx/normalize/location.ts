export interface PublicLocation {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  label: string;
}

function isValidCoordinatePair(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    !(latitude === 0 && longitude === 0)
  );
}

function formatCoordinate(value: number): string {
  return value
    .toFixed(6)
    .replace(/\.?0+$/, "")
    .replace(/^-0$/, "0");
}

/**
 * Produces a map-safe coordinate pair and an operator-facing location label.
 * An address is display metadata only and never changes marker coordinates.
 */
export function normalizeLocation(
  latitude: number,
  longitude: number,
  address?: string | null,
): PublicLocation {
  const normalizedAddress = address?.trim() || null;
  const hasCoordinates = isValidCoordinatePair(latitude, longitude);

  return {
    latitude: hasCoordinates ? latitude : null,
    longitude: hasCoordinates ? longitude : null,
    address: normalizedAddress,
    label:
      normalizedAddress ??
      (hasCoordinates
        ? `${formatCoordinate(latitude)}, ${formatCoordinate(longitude)}`
        : "Location unavailable"),
  };
}
