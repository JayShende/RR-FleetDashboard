import { NextResponse } from "next/server";

/**
 * Redirect with a relative Location so the browser stays on the host it used.
 * Next builds route-handler request URLs from the bind address, which is
 * https://localhost:3000 when the app sits behind nginx.
 */
export function redirectToPath(
  pathname: string,
  status: 303 | 307 = 303,
): NextResponse {
  if (!pathname.startsWith("/") || pathname.startsWith("//")) {
    throw new Error("Redirect path must stay on this host.");
  }

  return new NextResponse(null, {
    status,
    headers: {
      Location: pathname,
    },
  });
}
