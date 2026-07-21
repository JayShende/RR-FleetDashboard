import "server-only";

import type { ZodType } from "zod";

import { getServerEnv, type ParsedServerEnv } from "@/lib/env/server";

import {
  FleetxAuthenticationError,
  FleetxInvalidResponseError,
  FleetxNetworkError,
  FleetxNoLatestDataError,
  FleetxTimeoutError,
  FleetxUpstreamError,
  FleetxVehicleInaccessibleError,
} from "./errors";
import {
  getFleetxAccessToken,
  invalidateFleetxAccessToken,
} from "./token-cache";

type FleetxRequestEnv = Pick<
  ParsedServerEnv,
  "FLEETX_BASE_URL" | "FLEETX_REQUEST_TIMEOUT_MS"
>;

export type FleetxNotFoundKind = "vehicle" | "latest-trip";

export interface FleetxRequestOptions<T> {
  path: string;
  schema: ZodType<T>;
  notFoundKind?: FleetxNotFoundKind;
}

export interface FleetxRequestDependencies {
  fetch: typeof globalThis.fetch;
  env: FleetxRequestEnv;
  getAccessToken: () => Promise<string>;
  invalidateAccessToken: (token?: string) => void;
}

function createFleetxUrl(baseUrl: string, path: string): URL {
  const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(path.replace(/^\/+/, ""), normalizedBaseUrl);
}

function mapErrorResponse(
  status: number,
  notFoundKind: FleetxNotFoundKind | undefined,
): Error {
  if (status === 401 || status === 403) {
    return new FleetxAuthenticationError();
  }

  if (status === 404 && notFoundKind === "vehicle") {
    return new FleetxVehicleInaccessibleError();
  }

  if (status === 404 && notFoundKind === "latest-trip") {
    return new FleetxNoLatestDataError();
  }

  return new FleetxUpstreamError();
}

async function fetchWithToken(
  url: URL,
  token: string,
  dependencies: FleetxRequestDependencies,
): Promise<Response> {
  const signal = AbortSignal.timeout(dependencies.env.FLEETX_REQUEST_TIMEOUT_MS);

  try {
    return await dependencies.fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (
      signal.aborted ||
      (error instanceof Error &&
        (error.name === "AbortError" || error.name === "TimeoutError"))
    ) {
      throw new FleetxTimeoutError();
    }

    throw new FleetxNetworkError();
  }
}

/**
 * Shared authenticated request path for every Fleetx analytics endpoint.
 * An analytics 401 invalidates the rejected token and is retried exactly once.
 */
export async function requestFleetx<T>(
  options: FleetxRequestOptions<T>,
  dependencyOverrides?: Partial<FleetxRequestDependencies>,
): Promise<T> {
  const dependencies: FleetxRequestDependencies = {
    fetch: dependencyOverrides?.fetch ?? globalThis.fetch,
    env: dependencyOverrides?.env ?? getServerEnv(),
    getAccessToken:
      dependencyOverrides?.getAccessToken ?? getFleetxAccessToken,
    invalidateAccessToken:
      dependencyOverrides?.invalidateAccessToken ??
      invalidateFleetxAccessToken,
  };
  const url = createFleetxUrl(dependencies.env.FLEETX_BASE_URL, options.path);
  let token = await dependencies.getAccessToken();
  let response = await fetchWithToken(url, token, dependencies);

  if (response.status === 401) {
    dependencies.invalidateAccessToken(token);
    token = await dependencies.getAccessToken();
    response = await fetchWithToken(url, token, dependencies);

    if (response.status === 401) {
      dependencies.invalidateAccessToken(token);
    }
  }

  if (!response.ok) {
    throw mapErrorResponse(response.status, options.notFoundKind);
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    throw new FleetxInvalidResponseError();
  }

  const parsed = options.schema.safeParse(body);

  if (!parsed.success) {
    throw new FleetxInvalidResponseError();
  }

  return parsed.data;
}
