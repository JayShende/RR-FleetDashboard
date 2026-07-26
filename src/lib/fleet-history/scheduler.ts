import "server-only";

import {
  getFleetHistoryCaptureConfig,
  getFleetHistoryIntervalMs,
  type FleetHistoryCaptureConfig,
} from "./config";
import { runFleetHistoryCaptureTick } from "./run-capture-tick";

export interface FleetHistorySchedulerOptions {
  config?: FleetHistoryCaptureConfig;
  log?: (message: string) => void;
  runTick?: () => Promise<void>;
  setIntervalFn?: typeof setInterval;
  clearIntervalFn?: typeof clearInterval;
}

export interface FleetHistorySchedulerHandle {
  stop: () => void;
}

const schedulerStateKey = Symbol.for("dashboard_rr.fleetHistoryScheduler");

type SchedulerState = {
  intervalId: ReturnType<typeof setInterval> | undefined;
  inFlight: boolean;
};

function getSchedulerState(): SchedulerState {
  const globalState = globalThis as typeof globalThis & {
    [schedulerStateKey]?: SchedulerState;
  };

  if (!globalState[schedulerStateKey]) {
    globalState[schedulerStateKey] = {
      intervalId: undefined,
      inFlight: false,
    };
  }

  return globalState[schedulerStateKey]!;
}

function stopFleetHistoryCaptureScheduler(
  clearIntervalFn: typeof clearInterval = clearInterval,
): void {
  const state = getSchedulerState();

  if (state.intervalId !== undefined) {
    clearIntervalFn(state.intervalId);
    state.intervalId = undefined;
  }
}

/** Starts periodic fleet history capture while the server process is running. */
export function startFleetHistoryCaptureScheduler(
  options: FleetHistorySchedulerOptions = {},
): FleetHistorySchedulerHandle | undefined {
  const config = options.config ?? getFleetHistoryCaptureConfig();
  const log = options.log ?? console.log;
  const setIntervalFn = options.setIntervalFn ?? setInterval;
  const clearIntervalFn = options.clearIntervalFn ?? clearInterval;

  if (!config.enabled) {
    log("[fleet-history] scheduler disabled (FLEET_HISTORY_CAPTURE_ENABLED=false)");
    return undefined;
  }

  stopFleetHistoryCaptureScheduler(clearIntervalFn);

  const state = getSchedulerState();
  const intervalMs = getFleetHistoryIntervalMs(config);
  const executeTick =
    options.runTick ??
    (async () => {
      await runFleetHistoryCaptureTick({ log });
    });

  const runScheduledTick = async () => {
    if (state.inFlight) {
      log("[fleet-history] previous capture still running; skipping tick");
      return;
    }

    state.inFlight = true;

    try {
      await executeTick();
    } catch (error) {
      log(
        `[fleet-history] capture failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    } finally {
      state.inFlight = false;
    }
  };

  log(
    `[fleet-history] scheduler started; interval=${config.intervalMinutes} minute(s)`,
  );

  void runScheduledTick();
  state.intervalId = setIntervalFn(() => {
    void runScheduledTick();
  }, intervalMs);

  return {
    stop: () => {
      stopFleetHistoryCaptureScheduler(clearIntervalFn);
      log("[fleet-history] scheduler stopped");
    },
  };
}

export { stopFleetHistoryCaptureScheduler };
