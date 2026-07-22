import { FLEETX_ERROR_CODES } from "@/lib/fleetx/errors";

/** Application API error codes returned to the browser (never raw upstream bodies). */
export const APPLICATION_ERROR_CODES = {
  unauthorized: "UNAUTHORIZED",
  serverError: "SERVER_ERROR",
  invalidRequest: FLEETX_ERROR_CODES.invalidRequest,
  authenticationFailed: FLEETX_ERROR_CODES.authentication,
  timeout: FLEETX_ERROR_CODES.timeout,
  network: FLEETX_ERROR_CODES.network,
  invalidResponse: FLEETX_ERROR_CODES.invalidResponse,
  vehicleInaccessible: FLEETX_ERROR_CODES.vehicleInaccessible,
  noLatestData: FLEETX_ERROR_CODES.noLatestData,
  upstream: FLEETX_ERROR_CODES.upstream,
} as const;

export type ApplicationErrorCode =
  (typeof APPLICATION_ERROR_CODES)[keyof typeof APPLICATION_ERROR_CODES];

export type ApiErrorTone = "error" | "empty" | "warning";

export interface ApiErrorPresentation {
  code: string;
  title: string;
  description: string;
  /** Whether a Retry control should be shown. */
  recoverable: boolean;
  /** Application JWT missing/expired — redirect to login. */
  sessionExpired: boolean;
  tone: ApiErrorTone;
}

const SAFE_MESSAGE_PATTERN =
  /Bearer|password|secret|token|api[_-]?key|authorization|FLEETX_|ADMIN_/i;

function readErrorCode(error: unknown): string | undefined {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    return (error as { code: string }).code;
  }

  return undefined;
}

function readErrorMessage(error: unknown): string | undefined {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    const message = (error as { message: string }).message.trim();
    return message || undefined;
  }

  return undefined;
}

/** Strips messages that look like they contain secrets or credentials. */
export function sanitizeErrorMessage(
  message: string | undefined,
  fallback: string,
): string {
  if (!message) {
    return fallback;
  }

  if (SAFE_MESSAGE_PATTERN.test(message)) {
    return fallback;
  }

  return message;
}

/**
 * Maps an API/fetch error into a fixed, operator-facing presentation.
 * Secrets and raw upstream bodies must never appear in the result.
 */
export function resolveApiErrorPresentation(
  error: unknown,
  options?: {
    fallbackTitle?: string;
    fallbackDescription?: string;
  },
): ApiErrorPresentation {
  const code = readErrorCode(error) ?? "UNKNOWN";
  const fallbackDescription =
    options?.fallbackDescription ??
    "The request could not be completed. Try again or contact an administrator.";
  const safeMessage = sanitizeErrorMessage(
    readErrorMessage(error),
    fallbackDescription,
  );

  switch (code) {
    case APPLICATION_ERROR_CODES.unauthorized:
      return {
        code,
        title: "Session expired",
        description: "Your session has expired. Sign in again to continue.",
        recoverable: false,
        sessionExpired: true,
        tone: "warning",
      };

    case APPLICATION_ERROR_CODES.authenticationFailed:
      return {
        code,
        title: "Fleetx connection failed",
        description:
          "Fleetx authentication or configuration failed. Contact an administrator.",
        recoverable: false,
        sessionExpired: false,
        tone: "error",
      };

    case APPLICATION_ERROR_CODES.timeout:
      return {
        code,
        title: "Request timed out",
        description: sanitizeErrorMessage(
          readErrorMessage(error),
          "Fleetx did not respond in time. Previous data is kept when available.",
        ),
        recoverable: true,
        sessionExpired: false,
        tone: "error",
      };

    case APPLICATION_ERROR_CODES.network:
      return {
        code,
        title: "Network error",
        description: sanitizeErrorMessage(
          readErrorMessage(error),
          "Fleetx could not be reached. Previous data is kept when available.",
        ),
        recoverable: true,
        sessionExpired: false,
        tone: "error",
      };

    case APPLICATION_ERROR_CODES.invalidResponse:
      return {
        code,
        title: "Invalid Fleetx response",
        description:
          "Fleetx returned data in an unexpected format. Previous data is kept when available.",
        recoverable: true,
        sessionExpired: false,
        tone: "error",
      };

    case APPLICATION_ERROR_CODES.upstream:
    case APPLICATION_ERROR_CODES.serverError:
      return {
        code,
        title: options?.fallbackTitle ?? "Service unavailable",
        description: safeMessage,
        recoverable: true,
        sessionExpired: false,
        tone: "error",
      };

    case APPLICATION_ERROR_CODES.vehicleInaccessible:
      return {
        code,
        title: "Vehicle unavailable",
        description:
          "The vehicle was not found or is inaccessible in Fleetx right now.",
        recoverable: false,
        sessionExpired: false,
        tone: "empty",
      };

    case APPLICATION_ERROR_CODES.noLatestData:
      return {
        code,
        title: "Latest trip unavailable",
        description: "Fleetx has no latest trip data for this truck right now.",
        recoverable: false,
        sessionExpired: false,
        tone: "empty",
      };

    case APPLICATION_ERROR_CODES.invalidRequest:
      return {
        code,
        title: "Invalid request",
        description: "The request could not be processed. Check the selection and try again.",
        recoverable: false,
        sessionExpired: false,
        tone: "error",
      };

    default:
      return {
        code,
        title: options?.fallbackTitle ?? "Something went wrong",
        description: safeMessage,
        recoverable: true,
        sessionExpired: false,
        tone: "error",
      };
  }
}

/** True when an incremental/background refresh failed but prior UI data remains. */
export function isStaleAfterFailedRefresh(
  hasData: boolean,
  error: unknown,
): boolean {
  return Boolean(hasData && error);
}
