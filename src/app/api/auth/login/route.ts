import { NextResponse } from "next/server";

import {
  InvalidCredentialsError,
  verifyCredentials,
} from "@/lib/auth/credentials";
import { redirectToPath } from "@/lib/auth/redirect";
import {
  loginErrorMessages,
  loginRequestSchema,
  type LoginRequest,
} from "@/lib/auth/login-validation";
import { createSession } from "@/lib/auth/session";

type LoginErrorCode =
  | "INVALID_CREDENTIALS"
  | "MALFORMED_REQUEST"
  | "SERVER_ERROR";

function errorResponse(
  status: number,
  code: LoginErrorCode,
  message: string,
) {
  return NextResponse.json({ error: { code, message } }, { status });
}

async function readLoginRequest(request: Request): Promise<LoginRequest | null> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  let payload: unknown;

  try {
    if (contentType.includes("application/json")) {
      payload = await request.json();
    } else if (
      contentType.includes("application/x-www-form-urlencoded") ||
      contentType.includes("multipart/form-data")
    ) {
      payload = Object.fromEntries((await request.formData()).entries());
    } else {
      return null;
    }
  } catch {
    return null;
  }

  const result = loginRequestSchema.safeParse(payload);
  return result.success ? result.data : null;
}

export async function POST(request: Request) {
  const credentials = await readLoginRequest(request);

  if (!credentials) {
    return errorResponse(
      400,
      "MALFORMED_REQUEST",
      loginErrorMessages.malformedRequest,
    );
  }

  try {
    const email = verifyCredentials(credentials.email, credentials.password);
    await createSession(email, process.env.JWT_SECRET as string);

    if (
      request.headers
        .get("content-type")
        ?.toLowerCase()
        .includes("application/json")
    ) {
      return NextResponse.json({ redirectTo: "/dashboard" });
    }

    return redirectToPath("/dashboard");
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return errorResponse(
        401,
        "INVALID_CREDENTIALS",
        loginErrorMessages.invalidCredentials,
      );
    }

    console.error(
      "Dashboard login failed.",
      error instanceof Error ? error.name : "UnknownError",
    );
    return errorResponse(500, "SERVER_ERROR", loginErrorMessages.serverError);
  }
}
