export const DEFAULT_FLEET_HISTORY_INTERVAL_MINUTES = 5;

export interface FleetHistoryCaptureConfig {
  enabled: boolean;
  intervalMinutes: number;
}

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) {
    return defaultValue;
  }

  const normalized = value.trim().toLowerCase();

  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }

  return defaultValue;
}

function parsePositiveInteger(
  value: string | undefined,
  defaultValue: number,
): number {
  if (value === undefined || value.trim().length === 0) {
    return defaultValue;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return defaultValue;
  }

  return parsed;
}

/** Reads optional fleet history capture settings from environment variables. */
export function getFleetHistoryCaptureConfig(
  env: NodeJS.ProcessEnv = process.env,
): FleetHistoryCaptureConfig {
  return {
    enabled: parseBoolean(env.FLEET_HISTORY_CAPTURE_ENABLED, true),
    intervalMinutes: parsePositiveInteger(
      env.FLEET_HISTORY_INTERVAL_MINUTES,
      DEFAULT_FLEET_HISTORY_INTERVAL_MINUTES,
    ),
  };
}

export function getFleetHistoryIntervalMs(
  config: FleetHistoryCaptureConfig,
): number {
  return config.intervalMinutes * 60_000;
}
