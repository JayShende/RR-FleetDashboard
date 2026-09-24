import "server-only";

import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";

import {
  FleetHistoryS3ConfigError,
  normalizeFleetHistoryS3Prefix,
  requireFleetHistoryS3Config,
  type FleetHistoryS3Config,
} from "./s3-config";
import {
  fleetHistoryFileNameMatchesQuery,
  MAX_FLEET_HISTORY_SEARCH_RESULTS,
  MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH,
  normalizeFleetHistorySearchQuery,
} from "./s3-search";

export type FleetHistoryS3EntryType = "folder" | "file";

export interface FleetHistoryS3BrowseEntry {
  name: string;
  type: FleetHistoryS3EntryType;
  key?: string;
  size?: number;
  lastModified?: string;
  /** Path under the searched folder, including date segments when the file is nested. */
  relativePath?: string;
}

export interface FleetHistoryS3Breadcrumb {
  label: string;
  prefix: string;
}

export interface FleetHistoryS3BrowseResult {
  prefix: string;
  entries: FleetHistoryS3BrowseEntry[];
  breadcrumbs: FleetHistoryS3Breadcrumb[];
  /** True when nested search stopped before every matching file was collected. */
  truncated?: boolean;
}

export interface FleetHistoryS3FileResult {
  key: string;
  content: string;
  size: number;
  lastModified?: string;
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

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function getEntryName(fullPath: string): string {
  const trimmed = stripTrailingSlash(fullPath);
  const segments = trimmed.split("/").filter(Boolean);
  return segments.at(-1) ?? trimmed;
}

function buildBreadcrumbs(prefix: string): FleetHistoryS3Breadcrumb[] {
  const normalizedPrefix = normalizeFleetHistoryS3Prefix(prefix);
  const trimmed = stripTrailingSlash(normalizedPrefix);
  const segments = trimmed.split("/").filter(Boolean);
  const breadcrumbs: FleetHistoryS3Breadcrumb[] = [];

  for (let index = 0; index < segments.length; index += 1) {
    const segmentPrefix = `${segments.slice(0, index + 1).join("/")}/`;
    breadcrumbs.push({
      label: segments[index]!,
      prefix: segmentPrefix,
    });
  }

  return breadcrumbs;
}

/** Validates that a requested prefix or key stays within the configured root prefix. */
export function assertFleetHistoryS3KeyAllowed(
  keyOrPrefix: string,
  rootPrefix: string,
): void {
  const normalizedRoot = normalizeFleetHistoryS3Prefix(rootPrefix);
  const normalizedKey = keyOrPrefix.trim().replace(/^\/+/, "");

  if (normalizedKey.includes("..")) {
    throw new FleetHistoryS3ConfigError("Invalid S3 path.");
  }

  if (
    normalizedKey.length > 0 &&
    !normalizedKey.startsWith(stripTrailingSlash(normalizedRoot))
  ) {
    throw new FleetHistoryS3ConfigError("Invalid S3 path.");
  }
}

function resolveBrowsePrefix(
  requestedPrefix: string | undefined,
  rootPrefix: string,
): string {
  const normalizedRoot = normalizeFleetHistoryS3Prefix(rootPrefix);

  if (!requestedPrefix || requestedPrefix.trim().length === 0) {
    return normalizedRoot;
  }

  const normalizedRequest = normalizeFleetHistoryS3Prefix(requestedPrefix);
  assertFleetHistoryS3KeyAllowed(normalizedRequest, normalizedRoot);

  if (
    normalizedRequest !== normalizedRoot &&
    !normalizedRequest.startsWith(normalizedRoot)
  ) {
    throw new FleetHistoryS3ConfigError("Invalid S3 path.");
  }

  return normalizedRequest;
}

export async function browseFleetHistoryS3Prefix(
  requestedPrefix?: string,
  config: FleetHistoryS3Config = requireFleetHistoryS3Config(),
): Promise<FleetHistoryS3BrowseResult> {
  const prefix = resolveBrowsePrefix(requestedPrefix, config.prefix);
  const client = createS3Client(config);
  const response = await client.send(
    new ListObjectsV2Command({
      Bucket: config.bucket,
      Prefix: prefix,
      Delimiter: "/",
    }),
  );

  const folderEntries =
    response.CommonPrefixes?.map((entry) => {
      const fullPrefix = entry.Prefix ?? "";
      return {
        name: getEntryName(fullPrefix),
        type: "folder" as const,
      };
    }) ?? [];

  const fileEntries =
    response.Contents?.flatMap((entry) => {
      const key = entry.Key;

      if (!key || key === prefix || key.endsWith("/")) {
        return [];
      }

      return [
        {
          name: getEntryName(key),
          type: "file" as const,
          key,
          size: entry.Size,
          lastModified: entry.LastModified?.toISOString(),
        },
      ];
    }) ?? [];

  const entries = [...folderEntries, ...fileEntries].sort((left, right) => {
    if (left.type !== right.type) {
      return left.type === "folder" ? -1 : 1;
    }

    return left.name.localeCompare(right.name);
  });

  return {
    prefix,
    entries,
    breadcrumbs: buildBreadcrumbs(prefix),
  };
}

const MAX_FLEET_HISTORY_SEARCH_LIST_PAGES = 100;

/**
 * Lists vehicle files under the current folder, including nested year, month, and date folders.
 */
export async function searchFleetHistoryS3Prefix(
  requestedPrefix: string | undefined,
  query: string,
  config: FleetHistoryS3Config = requireFleetHistoryS3Config(),
): Promise<FleetHistoryS3BrowseResult> {
  const normalizedQuery = normalizeFleetHistorySearchQuery(query);

  if (normalizedQuery.length < MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH) {
    throw new FleetHistoryS3ConfigError(
      "Enter at least 2 characters to search vehicle files.",
    );
  }

  const prefix = resolveBrowsePrefix(requestedPrefix, config.prefix);
  const client = createS3Client(config);
  const matches: FleetHistoryS3BrowseEntry[] = [];
  let continuationToken: string | undefined;
  let truncated = false;
  let pages = 0;

  do {
    const response = await client.send(
      new ListObjectsV2Command({
        Bucket: config.bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
        MaxKeys: 1000,
      }),
    );
    pages += 1;

    for (const entry of response.Contents ?? []) {
      const key = entry.Key;

      if (!key || key === prefix || key.endsWith("/") || !key.toLowerCase().endsWith(".json")) {
        continue;
      }

      const name = getEntryName(key);

      if (!fleetHistoryFileNameMatchesQuery(name, query)) {
        continue;
      }

      matches.push({
        name,
        type: "file",
        key,
        size: entry.Size,
        lastModified: entry.LastModified?.toISOString(),
        relativePath: key.startsWith(prefix) ? key.slice(prefix.length) : name,
      });

      if (matches.length >= MAX_FLEET_HISTORY_SEARCH_RESULTS) {
        truncated = true;
        break;
      }
    }

    if (truncated) {
      break;
    }

    continuationToken = response.IsTruncated
      ? response.NextContinuationToken
      : undefined;

    if (pages >= MAX_FLEET_HISTORY_SEARCH_LIST_PAGES && continuationToken) {
      truncated = true;
      break;
    }
  } while (continuationToken);

  matches.sort((left, right) =>
    (left.relativePath ?? left.name).localeCompare(right.relativePath ?? right.name, undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );

  return {
    prefix,
    entries: matches,
    breadcrumbs: buildBreadcrumbs(prefix),
    truncated,
  };
}

export async function getFleetHistoryS3File(
  key: string,
  config: FleetHistoryS3Config = requireFleetHistoryS3Config(),
): Promise<FleetHistoryS3FileResult> {
  const normalizedKey = key.trim().replace(/^\/+/, "");
  assertFleetHistoryS3KeyAllowed(normalizedKey, config.prefix);

  if (!normalizedKey.startsWith(stripTrailingSlash(config.prefix))) {
    throw new FleetHistoryS3ConfigError("Invalid S3 path.");
  }

  if (!normalizedKey.endsWith(".json")) {
    throw new FleetHistoryS3ConfigError("Only JSON fleet history files can be opened.");
  }

  const client = createS3Client(config);
  const response = await client.send(
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: normalizedKey,
    }),
  );

  const content = await response.Body?.transformToString("utf8");

  if (!content) {
    throw new FleetHistoryS3ConfigError("The selected S3 file is empty.");
  }

  return {
    key: normalizedKey,
    content,
    size: response.ContentLength ?? content.length,
    lastModified: response.LastModified?.toISOString(),
  };
}
