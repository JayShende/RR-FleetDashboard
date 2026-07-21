import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
} from "@/lib/auth/constants";
import { verifySessionToken } from "@/lib/auth/token";
import { normalizeAdminEmail } from "@/lib/env/validation";

function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(),
    expires: new Date(0),
    maxAge: 0,
  });
}

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const secret = process.env.JWT_SECRET;
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!token || !secret || !adminEmail) {
    return false;
  }

  try {
    const session = await verifySessionToken(token, secret);
    return session?.email === normalizeAdminEmail(adminEmail);
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasCookie = request.cookies.has(SESSION_COOKIE_NAME);
  const isAuthenticated = await hasValidSession(request);
  const isLogin = pathname === "/login";
  const isFleetApi =
    pathname === "/api/fleet" || pathname.startsWith("/api/fleet/");

  if (isFleetApi && !isAuthenticated) {
    const response = NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required.",
        },
      },
      { status: 401 },
    );

    if (hasCookie) {
      clearSessionCookie(response);
    }

    return response;
  }

  if (isLogin && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!isLogin && !isAuthenticated) {
    const response = NextResponse.redirect(new URL("/login", request.url));

    if (hasCookie) {
      clearSessionCookie(response);
    }

    return response;
  }

  if (isLogin && hasCookie && !isAuthenticated) {
    const response = NextResponse.next();
    clearSessionCookie(response);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/fleet/:path*",
    "/api/fleet/:path*",
  ],
};
