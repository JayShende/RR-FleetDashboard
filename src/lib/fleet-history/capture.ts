import { hasValidCoordinates } from "@/lib/fleetx/location";
import type {
  FleetSnapshotViewModel,
  FleetVehicleViewModel,
} from "@/lib/fleetx/view-models";

import { getFleetHistoryRoot, resolveFleetHistoryFilePath } from "./paths";
import { appendFleetHistorySnapshot } from "./storage";
import type { FleetHistorySnapshot } from "./types";

export interface CaptureFleetHistoryResult {
  captured: number;
  skipped: number;
  errors: string[];
}

export interface CaptureFleetHistoryDependencies {
  getSnapshot: () => Promise<FleetSnapshotViewModel>;
  now?: () => Date;
  root?: string;
  log?: (message: string) => void;
  appendSnapshot?: (
    filePath: string,
    snapshot: FleetHistorySnapshot,
  ) => Promise<{ created: boolean }>;
}

export function shouldCaptureVehicle(vehicle: FleetVehicleViewModel): boolean {
  const isActiveStatus =
    vehicle.currentStatusCategory === "RUNNING" ||
    vehicle.currentStatusCategory === "IDLE";

  if (!isActiveStatus) {
    return false;
  }

  const latitude = vehicle.location.latitude;
  const longitude = vehicle.location.longitude;

  if (latitude === null || longitude === null) {
    return false;
  }

  return hasValidCoordinates({ latitude, longitude });
}

export function toFleetHistorySnapshot(
  vehicle: FleetVehicleViewModel,
  capturedAt: Date,
): FleetHistorySnapshot {
  const latitude = vehicle.location.latitude!;
  const longitude = vehicle.location.longitude!;

  return {
    capturedAt: capturedAt.toISOString(),
    vehicleId: vehicle.vehicleId,
    vehicleNumber: vehicle.vehicleNumber,
    latitude,
    longitude,
    speed: vehicle.speed,
    rawStatus: vehicle.rawCurrentStatus,
    statusCategory: vehicle.currentStatusCategory,
    address: vehicle.location.address,
    driverName: vehicle.driverName,
    lastUpdatedAt: vehicle.lastUpdatedAt,
    totalOdometer: vehicle.totalOdometer,
  };
}

export async function captureFleetHistoryTick(
  dependencies: CaptureFleetHistoryDependencies,
): Promise<CaptureFleetHistoryResult> {
  const now = dependencies.now ?? (() => new Date());
  const capturedAt = now();
  const root = dependencies.root ?? getFleetHistoryRoot();
  const appendSnapshot =
    dependencies.appendSnapshot ?? appendFleetHistorySnapshot;
  const log = dependencies.log ?? (() => {});

  const snapshot = await dependencies.getSnapshot();
  const result: CaptureFleetHistoryResult = {
    captured: 0,
    skipped: 0,
    errors: [],
  };

  for (const vehicle of snapshot.vehicles) {
    if (!shouldCaptureVehicle(vehicle)) {
      result.skipped += 1;
      continue;
    }

    try {
      const historySnapshot = toFleetHistorySnapshot(vehicle, capturedAt);
      const filePath = resolveFleetHistoryFilePath(
        root,
        vehicle.vehicleNumber,
        capturedAt,
      );

      const { created } = await appendSnapshot(filePath, historySnapshot);

      if (created) {
        log(`[fleet-history] created ${filePath}`);
      } else {
        log(`[fleet-history] appended ${filePath}`);
      }

      result.captured += 1;
    } catch (error) {
      result.errors.push(
        `Failed to capture ${vehicle.vehicleNumber}: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  return result;
}
