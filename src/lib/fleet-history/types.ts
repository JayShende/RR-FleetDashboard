import { z } from "zod";

import { VEHICLE_STATUS_CATEGORIES } from "@/lib/fleetx/normalize/status";

export interface FleetHistorySnapshot {
  capturedAt: string;
  vehicleId: number;
  vehicleNumber: string;
  latitude: number;
  longitude: number;
  speed: number;
  rawStatus: string;
  statusCategory: (typeof VEHICLE_STATUS_CATEGORIES)[number];
  address: string | null;
  driverName: string;
  lastUpdatedAt: string | null;
  totalOdometer?: number;
}

/** Accepts ISO strings or Fleetx numeric timestamps from Lambda day files. */
export function normalizeFleetHistoryLastUpdatedAt(
  value: unknown,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const parsed = new Date(value);

    if (Number.isFinite(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  return null;
}

export const fleetHistoryLastUpdatedAtSchema = z.preprocess(
  normalizeFleetHistoryLastUpdatedAt,
  z.string().nullable(),
);

function coerceOptionalOdometer(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") {
    return undefined;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.trim());

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

/** Copies `odometer` onto `totalOdometer` when the canonical field is absent. */
export function normalizeFleetHistoryOdometer(value: unknown): unknown {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const record = { ...(value as Record<string, unknown>) };
  const totalOdometer =
    coerceOptionalOdometer(record.totalOdometer) ??
    coerceOptionalOdometer(record.odometer);

  if (totalOdometer !== undefined) {
    record.totalOdometer = totalOdometer;
  }

  return record;
}

export const fleetHistorySnapshotSchema = z.preprocess(
  normalizeFleetHistoryOdometer,
  z.object({
    capturedAt: z.string().trim().min(1),
    vehicleId: z.number().int().positive(),
    vehicleNumber: z.string().trim().min(1),
    latitude: z.number().finite(),
    longitude: z.number().finite(),
    speed: z.number().finite(),
    rawStatus: z.string(),
    statusCategory: z.enum(VEHICLE_STATUS_CATEGORIES),
    address: z.string().nullable(),
    driverName: z.string(),
    lastUpdatedAt: fleetHistoryLastUpdatedAtSchema,
    totalOdometer: z.number().finite().optional(),
  }),
);

export type ParsedFleetHistorySnapshot = z.infer<typeof fleetHistorySnapshotSchema>;
