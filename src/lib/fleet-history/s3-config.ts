export const DEFAULT_FLEET_HISTORY_S3_PREFIX = "fleethistory";
export const DEFAULT_AWS_REGION = "ap-south-1";

export interface FleetHistoryS3Config {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  bucket: string;
  prefix: string;
}

export class FleetHistoryS3ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FleetHistoryS3ConfigError";
  }
}

/** Ensures the S3 prefix has no leading slash and ends with `/`. */
export function normalizeFleetHistoryS3Prefix(prefix: string): string {
  const trimmed = prefix.trim().replace(/^\/+/, "").replace(/\/+$/, "");

  return trimmed.length > 0 ? `${trimmed}/` : "";
}

/** Reads optional fleet history S3 settings from environment variables. */
export function getFleetHistoryS3Config(
  env: NodeJS.ProcessEnv = process.env,
): FleetHistoryS3Config | null {
  const accessKeyId = env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.AWS_SECRET_ACCESS_KEY?.trim();
  const bucket = env.FLEET_HISTORY_S3_BUCKET?.trim();
  const region = env.AWS_REGION?.trim() || DEFAULT_AWS_REGION;
  const configuredPrefix =
    env.FLEET_HISTORY_S3_PREFIX?.trim() || DEFAULT_FLEET_HISTORY_S3_PREFIX;

  if (!accessKeyId || !secretAccessKey || !bucket) {
    return null;
  }

  return {
    accessKeyId,
    secretAccessKey,
    region,
    bucket,
    prefix: normalizeFleetHistoryS3Prefix(configuredPrefix),
  };
}

/** Requires fleet history S3 settings or throws a safe operator-facing error. */
export function requireFleetHistoryS3Config(
  env: NodeJS.ProcessEnv = process.env,
): FleetHistoryS3Config {
  const config = getFleetHistoryS3Config(env);

  if (!config) {
    throw new FleetHistoryS3ConfigError(
      "Fleet history S3 is not configured. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and FLEET_HISTORY_S3_BUCKET.",
    );
  }

  return config;
}
