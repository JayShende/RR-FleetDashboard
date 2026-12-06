import type { FleetHistorySnapshot } from "./types";

export type FleetHistoryS3RangeSourceStatus = "ok" | "missing" | "invalid";

export interface FleetHistoryS3RangeSource {
  key: string;
  istDay: string;
  status: FleetHistoryS3RangeSourceStatus;
  snapshotCount: number;
  message?: string;
}

export interface FleetHistoryS3RangeResult {
  vehicleNumber: string;
  fromMs: number;
  toMs: number;
  snapshots: FleetHistorySnapshot[];
  sources: FleetHistoryS3RangeSource[];
  /** True when every overlapping day file was missing or invalid. */
  empty: boolean;
}

export class FleetHistoryS3RangeError extends Error {
  constructor(
    message: string,
    readonly code: "INVALID_RANGE" | "INVALID_VEHICLE" | "NO_DATA",
  ) {
    super(message);
    this.name = "FleetHistoryS3RangeError";
  }
}