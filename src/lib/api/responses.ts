import "server-only";

import { NextResponse } from "next/server";

import { AuthenticationRequiredError } from "@/lib/auth/require-session";
import {
  FleetxAuthenticationError,
  FleetxError,
  FleetxInvalidRequestError,
  FleetxInvalidResponseError,
  FleetxNetworkError,
  FleetxNoLatestDataError,
  FleetxTimeoutError,
  FleetxUpstreamError,
  FleetxVehicleInaccessibleError,
} from "@/lib/fleetx/errors";

export const PRIVATE_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
} as const;

export function apiSuccess<T>(data: T, status = 200): NextResponse<{ data: T }> {
  return NextResponse.json({ data }, { status, headers: PRIVATE_NO_STORE_HEADERS });
}

export function apiError(
  code: string,
  message: string,
  status: number,
): NextResponse<{ error: { code: string; message: string } }> {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: PRIVATE_NO_STORE_HEADERS },
  );
}

function mapFleetxError(error: FleetxError): NextResponse {
  if (error instanceof FleetxInvalidRequestError) {
    return apiError(error.code, error.message, 400);
  }

  if (error instanceof FleetxVehicleInaccessibleError) {
    return apiError(error.code, error.message, 404);
  }

  if (error instanceof FleetxNoLatestDataError) {
    return apiError(error.code, error.message, 404);
  }

  if (error instanceof FleetxAuthenticationError) {
    return apiError(error.code, error.message, 502);
  }

  if (error instanceof FleetxTimeoutError) {
    return apiError(error.code, error.message, 504);
  }

  if (
    error instanceof FleetxNetworkError ||
    error instanceof FleetxInvalidResponseError ||
    error instanceof FleetxUpstreamError
  ) {
    return apiError(error.code, error.message, 502);
  }

  return apiError(error.code, error.message, 502);
}

export function mapApplicationError(error: unknown): NextResponse {
  if (error instanceof AuthenticationRequiredError) {
    return apiError("UNAUTHORIZED", "Authentication required.", 401);
  }

  if (error instanceof FleetxError) {
    return mapFleetxError(error);
  }

  console.error(
    "Unexpected fleet API failure.",
    error instanceof Error ? error.name : "UnknownError",
  );
  return apiError(
    "SERVER_ERROR",
    "The request could not be completed.",
    500,
  );
}
