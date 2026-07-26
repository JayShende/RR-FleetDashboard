import { getFleetSnapshot } from "@/lib/cache/fleet-snapshot";

import { captureFleetHistoryTick, type CaptureFleetHistoryResult } from "./capture";

export async function runFleetHistoryCaptureTick(options?: {
  log?: (message: string) => void;
  logError?: (message: string) => void;
}): Promise<CaptureFleetHistoryResult> {
  const log = options?.log ?? console.log;
  const logError = options?.logError ?? console.error;

  const result = await captureFleetHistoryTick({
    getSnapshot: getFleetSnapshot,
    log,
  });

  log(
    `[fleet-history] captured=${result.captured} skipped=${result.skipped} errors=${result.errors.length}`,
  );

  for (const error of result.errors) {
    logError(`[fleet-history] ${error}`);
  }

  return result;
}
