import "server-only";

import { getServerEnv, type ParsedServerEnv } from "@/lib/env/server";

import {
  FleetxAuthenticationError,
  FleetxInvalidResponseError,
  FleetxNetworkError,
  FleetxTimeoutError,
  FleetxUpstreamError,
} from "./errors";
import { fleetxLoginResponseSchema } from "./schemas";

const FLEETX_LOGIN_PATH = "/api/v1/login";

type FleetxLoginEnv = Pick<
  ParsedServerEnv,
  | "FLEETX_BASE_URL"
  | "FLEETX_BASIC_AUTH"
  | "FLEETX_USERNAME"
  | "FLEETX_PASSWORD"
  | "FLEETX_REQUEST_TIMEOUT_MS"
>;

export interface FleetxLoginDependencies {
  fetch: typeof globalThis.fetch;
  env: FleetxLoginEnv;
}

export { FleetxAuthenticationError } from "./errors";

function createLoginUrl(baseUrl: string): URL {
  const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

  return new URL(FLEETX_LOGIN_PATH.slice(1), normalizedBaseUrl);
}

/**
 * Authenticates directly with Fleetx and returns only the bearer token.
 *
 * Credentials, the response body, and schema details deliberately never enter
 * error messages or logs because the complete login exchange is sensitive.
 */
export async function authenticateFleetx(
  dependencies?: Partial<FleetxLoginDependencies>,
): Promise<string> {
  const env = dependencies?.env ?? getServerEnv();
  const fetchImpl = dependencies?.fetch ?? globalThis.fetch;
  const formData = new FormData();

  formData.set("username", env.FLEETX_USERNAME);
  formData.set("password", env.FLEETX_PASSWORD);
  formData.set("grant_type", "password");

  let response: Response;

  try {
    const signal = AbortSignal.timeout(env.FLEETX_REQUEST_TIMEOUT_MS);
    response = await fetchImpl(createLoginUrl(env.FLEETX_BASE_URL), {
      method: "POST",
      headers: {
        Authorization: `Basic ${env.FLEETX_BASIC_AUTH}`,
      },
      body: formData,
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "AbortError" || error.name === "TimeoutError")
    ) {
      throw new FleetxTimeoutError();
    }

    throw new FleetxNetworkError();
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new FleetxAuthenticationError();
    }

    throw new FleetxUpstreamError();
  }

  try {
    const parsed = fleetxLoginResponseSchema.parse(await response.json());

    if (parsed.access_token.length === 0) {
      throw new FleetxInvalidResponseError();
    }

    return parsed.access_token;
  } catch {
    throw new FleetxInvalidResponseError();
  }
}
