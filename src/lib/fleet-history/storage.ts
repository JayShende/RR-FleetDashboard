import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { FleetHistorySnapshot } from "./types";

export interface AppendFleetHistoryResult {
  created: boolean;
}

function isFileNotFound(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

async function readFleetHistorySnapshots(
  filePath: string,
): Promise<FleetHistorySnapshot[]> {
  const content = await readFile(filePath, "utf8");
  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(`Fleet history file contains invalid JSON: ${filePath}`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`Fleet history file must contain a JSON array: ${filePath}`);
  }

  return parsed as FleetHistorySnapshot[];
}

/** Appends one snapshot to a JSON array day file, creating the file when needed. */
export async function appendFleetHistorySnapshot(
  filePath: string,
  snapshot: FleetHistorySnapshot,
): Promise<AppendFleetHistoryResult> {
  await mkdir(path.dirname(filePath), { recursive: true });

  let created = false;
  let snapshots: FleetHistorySnapshot[] = [];

  try {
    await access(filePath);
    snapshots = await readFleetHistorySnapshots(filePath);
  } catch (error) {
    if (!isFileNotFound(error)) {
      throw error;
    }

    created = true;
  }

  snapshots.push(snapshot);

  const tempPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.tmp`,
  );

  await writeFile(tempPath, `${JSON.stringify(snapshots, null, 2)}\n`, "utf8");
  await rename(tempPath, filePath);

  return { created };
}
