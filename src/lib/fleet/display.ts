import {
  isAvailableMetric,
  UNAVAILABLE_METRIC_LABEL,
} from "@/lib/display/metrics";
import type { PublicLocation } from "@/lib/fleetx/normalize/location";
import type { PublicDeviceAttributes } from "@/lib/fleetx/view-models";

/** Formats a driver name, preserving Fleetx empty values as unavailable. */
export function formatDriverName(driverName: string | null | undefined): string {
  const normalized = driverName?.trim();

  return normalized ? normalized : UNAVAILABLE_METRIC_LABEL;
}

/** Formats a trimmed Fleetx text field for operator-facing detail views. */
export function formatTextField(value: string | null | undefined): string {
  const normalized = value?.trim();

  return normalized ? normalized : UNAVAILABLE_METRIC_LABEL;
}

/** Formats a Fleetx-reported vehicle year without inventing values. */
export function formatVehicleYear(year: number | null | undefined): string {
  if (!isAvailableMetric(year) || year <= 0) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  return year.toLocaleString("en-IN");
}

/** Formats coordinate values for display when address metadata is absent. */
export function formatCoordinatePair(
  latitude: number | null,
  longitude: number | null,
): string {
  if (!isAvailableMetric(latitude) || !isAvailableMetric(longitude)) {
    return UNAVAILABLE_METRIC_LABEL;
  }

  const formatCoordinate = (value: number) =>
    value
      .toFixed(6)
      .replace(/\.?0+$/, "")
      .replace(/^-0$/, "0");

  return `${formatCoordinate(latitude)}, ${formatCoordinate(longitude)}`;
}

/** Formats location metadata for truck detail views. */
export function formatLocationLabel(location: PublicLocation): string {
  return location.label.trim() || UNAVAILABLE_METRIC_LABEL;
}

/** Formats one approved provider-reported device attribute value. */
export function formatReportedDeviceValue(
  value: string | number | boolean,
): string {
  if (typeof value === "boolean") {
    return value ? "On" : "Off";
  }

  if (typeof value === "number") {
    return isAvailableMetric(value)
      ? value.toLocaleString("en-IN")
      : UNAVAILABLE_METRIC_LABEL;
  }

  const normalized = value.trim();

  return normalized ? normalized : UNAVAILABLE_METRIC_LABEL;
}

const VISIBLE_DEVICE_ATTRIBUTE_LABELS = {
  battery: "Battery",
  ignition: "Ignition",
  powerState: "Power state",
  powerStatus: "Power status",
  rssi: "RSSI",
  sat: "Satellites",
} as const satisfies Record<
  keyof Pick<
    PublicDeviceAttributes,
    "battery" | "ignition" | "powerState" | "powerStatus" | "rssi" | "sat"
  >,
  string
>;

export interface VisibleDeviceAttribute {
  key: keyof typeof VISIBLE_DEVICE_ATTRIBUTE_LABELS;
  label: string;
  value: string;
}

/** Returns approved device attributes that Fleetx supplied for display. */
export function getVisibleDeviceAttributes(
  attributes: PublicDeviceAttributes,
): VisibleDeviceAttribute[] {
  const visibleAttributes: VisibleDeviceAttribute[] = [];

  for (const key of Object.keys(
    VISIBLE_DEVICE_ATTRIBUTE_LABELS,
  ) as Array<keyof typeof VISIBLE_DEVICE_ATTRIBUTE_LABELS>) {
    const rawValue = attributes[key];

    if (rawValue === undefined) {
      continue;
    }

    visibleAttributes.push({
      key,
      label: VISIBLE_DEVICE_ATTRIBUTE_LABELS[key],
      value: formatReportedDeviceValue(rawValue),
    });
  }

  return visibleAttributes;
}

/** Formats vehicle make and model for table display. */
export function formatMakeModel(
  vehicleMake: string | null | undefined,
  vehicleModel: string | null | undefined,
): string {
  const parts = [vehicleMake?.trim(), vehicleModel?.trim()].filter(Boolean);

  return parts.length > 0 ? parts.join(" ") : UNAVAILABLE_METRIC_LABEL;
}

/** Builds the truck detail route for a fleet vehicle. */
export function getTruckDetailHref(vehicleId: number): string {
  return `/fleet/${vehicleId}`;
}
