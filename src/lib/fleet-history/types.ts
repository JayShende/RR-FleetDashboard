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

export const fleetHistorySnapshotSchema = z.object({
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
});

export type ParsedFleetHistorySnapshot = z.infer<typeof fleetHistorySnapshotSchema>;
