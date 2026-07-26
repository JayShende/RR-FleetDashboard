import { z } from "zod";

import { fleetHistorySnapshotSchema } from "./types";
import type { FleetHistorySnapshot } from "./types";

const SECRET_PATTERN =
  /(password|secret|token|basic_auth|authorization|bearer|api[_-]?key)/i;

export class FleetHistoryUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FleetHistoryUploadError";
  }
}

function sanitizeValidationMessage(message: string): string {
  if (SECRET_PATTERN.test(message)) {
    return "The uploaded file contains invalid data.";
  }

  return message;
}

function parseJsonArrayContent(content: string): unknown[] {
  const trimmed = content.trim();

  if (trimmed.length === 0) {
    throw new FleetHistoryUploadError("The uploaded file is empty.");
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new FleetHistoryUploadError("The uploaded JSON file is invalid.");
  }

  if (!Array.isArray(parsed)) {
    throw new FleetHistoryUploadError(
      "JSON uploads must contain an array of snapshot records.",
    );
  }

  if (parsed.length === 0) {
    throw new FleetHistoryUploadError("The uploaded file contains no records.");
  }

  return parsed;
}

function validateSnapshots(records: unknown[]): FleetHistorySnapshot[] {
  const snapshots: FleetHistorySnapshot[] = [];

  for (const [index, record] of records.entries()) {
    const result = fleetHistorySnapshotSchema.safeParse(record);

    if (!result.success) {
      const issue = result.error.issues[0];
      const pathLabel =
        issue.path.length > 0 ? issue.path.join(".") : "record";
      const message = sanitizeValidationMessage(
        `Record ${index + 1}: ${pathLabel} ${issue.message}`,
      );

      throw new FleetHistoryUploadError(message);
    }

    snapshots.push(result.data);
  }

  return snapshots;
}

/** Parses uploaded JSON array day files into validated snapshots. */
export function parseFleetHistoryUpload(
  fileName: string,
  content: string,
): FleetHistorySnapshot[] {
  const normalizedName = fileName.trim().toLowerCase();

  if (!normalizedName.endsWith(".json")) {
    throw new FleetHistoryUploadError("Upload a captured .json day file.");
  }

  return validateSnapshots(parseJsonArrayContent(content));
}

/** Returns true when the error is a user-facing upload validation error. */
export function isFleetHistoryUploadError(
  error: unknown,
): error is FleetHistoryUploadError {
  return error instanceof FleetHistoryUploadError;
}

/** Ensures every snapshot in an upload belongs to the same vehicle. */
export function assertSingleVehicleUpload(
  snapshots: FleetHistorySnapshot[],
): FleetHistorySnapshot[] {
  if (snapshots.length === 0) {
    throw new FleetHistoryUploadError("The uploaded file contains no records.");
  }

  const vehicleIds = new Set(snapshots.map((snapshot) => snapshot.vehicleId));
  const vehicleNumbers = new Set(
    snapshots.map((snapshot) => snapshot.vehicleNumber),
  );

  if (vehicleIds.size > 1 || vehicleNumbers.size > 1) {
    throw new FleetHistoryUploadError(
      "Upload one vehicle day file at a time.",
    );
  }

  return snapshots;
}

export const fleetHistoryUploadSchema = z.array(fleetHistorySnapshotSchema);
