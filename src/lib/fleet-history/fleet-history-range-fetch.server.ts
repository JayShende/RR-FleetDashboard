import "server-only";

import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";

import {
  FleetHistoryS3RangeError,
  type FleetHistoryS3RangeResult,
  type FleetHistoryS3RangeSource,
} from "./fleet-history-range-result";
import {
  buildFleetHistoryS3KeyForVehicleDay,
  filterFleetHistorySnapshotsToTimeRange,
  listIstCalendarDaysOverlappingRange,
} from "./fleet-history-range-utils";
import {
  assertSingleVehicleUpload,
  isFleetHistoryUploadError,
  parseFleetHistoryUpload,
} from "./parse-upload";
import { requireFleetHistoryS3Config, type FleetHistoryS3Config } from "./s3-config";
import type { FleetHistorySnapshot } from "./types";

function isS3ObjectMissing(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const record = error as { name?: string; $metadata?: { httpStatusCode?: number } };

  return (
    record.name === "NoSuchKey" ||
    record.name === "NotFound" ||
    record.$metadata?.httpStatusCode === 404
  );
}

function createS3Client(config: FleetHistoryS3Config): S3Client {
  return new S3Client({
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

function sortSnapshots(snapshots: FleetHistorySnapshot[]): FleetHistorySnapshot[] {
  return [...snapshots].sort((left, right) => {
    const leftMs = Date.parse(left.capturedAt);
    const rightMs = Date.parse(right.capturedAt);

    if (Number.isFinite(leftMs) && Number.isFinite(rightMs) && leftMs !== rightMs) {
      return leftMs - rightMs;
    }

    return left.capturedAt.localeCompare(right.capturedAt);
  });
}

export async function fetchFleetHistoryS3Range(
  vehicleNumber: string,
  fromMs: number,
  toMs: number,
  config: FleetHistoryS3Config = requireFleetHistoryS3Config(),
): Promise<FleetHistoryS3RangeResult> {
  const trimmedVehicle = vehicleNumber.trim();

  if (trimmedVehicle.length === 0) {
    throw new FleetHistoryS3RangeError(
      "Enter a vehicle registration number.",
      "INVALID_VEHICLE",
    );
  }

  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) {
    throw new FleetHistoryS3RangeError(
      "Select valid start and end timestamps.",
      "INVALID_RANGE",
    );
  }

  if (toMs < fromMs) {
    throw new FleetHistoryS3RangeError(
      "End timestamp must be the same as or after the start timestamp.",
      "INVALID_RANGE",
    );
  }

  const overlappingDays = listIstCalendarDaysOverlappingRange(fromMs, toMs);

  if (overlappingDays.length === 0) {
    throw new FleetHistoryS3RangeError(
      "Select valid start and end timestamps.",
      "INVALID_RANGE",
    );
  }

  const client = createS3Client(config);
  const sources: FleetHistoryS3RangeSource[] = [];
  const merged: FleetHistorySnapshot[] = [];

  for (const day of overlappingDays) {
    const key = buildFleetHistoryS3KeyForVehicleDay(config, trimmedVehicle, day);

    try {
      const response = await client.send(
        new GetObjectCommand({
          Bucket: config.bucket,
          Key: key,
        }),
      );
      const content = await response.Body?.transformToString("utf8");

      if (!content || content.trim().length === 0) {
        sources.push({
          key,
          istDay: day.dayFolder,
          status: "invalid",
          snapshotCount: 0,
          message: "File is empty.",
        });
        continue;
      }

      const snapshots = parseFleetHistoryUpload(`${day.dayFolder}.json`, content);
      merged.push(...snapshots);
      sources.push({
        key,
        istDay: day.dayFolder,
        status: "ok",
        snapshotCount: snapshots.length,
      });
    } catch (error) {
      if (isS3ObjectMissing(error)) {
        sources.push({
          key,
          istDay: day.dayFolder,
          status: "missing",
          snapshotCount: 0,
        });
        continue;
      }

      if (isFleetHistoryUploadError(error)) {
        sources.push({
          key,
          istDay: day.dayFolder,
          status: "invalid",
          snapshotCount: 0,
          message: error.message,
        });
        continue;
      }

      throw error;
    }
  }

  const loadedSnapshots = sortSnapshots(assertSingleVehicleUpload(merged));
  const snapshots = filterFleetHistorySnapshotsToTimeRange(
    loadedSnapshots,
    fromMs,
    toMs,
  );
  const hasLoadedFiles = sources.some((source) => source.status === "ok");

  if (!hasLoadedFiles) {
    throw new FleetHistoryS3RangeError(
      "No fleet history files were found for that vehicle in the selected range.",
      "NO_DATA",
    );
  }

  if (snapshots.length === 0) {
    throw new FleetHistoryS3RangeError(
      "Day files were found, but none of the captured snapshots fall between your start and end timestamps.",
      "NO_DATA",
    );
  }

  return {
    vehicleNumber: trimmedVehicle,
    fromMs,
    toMs,
    snapshots,
    sources,
    empty: snapshots.length === 0,
  };
}