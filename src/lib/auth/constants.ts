export const SESSION_COOKIE_NAME = "rr_session";
export const SESSION_DURATION_SECONDS = 8 * 60 * 60;
export const SESSION_ALGORITHM = "HS256";
export const SESSION_ISSUER = "rahul-roadways-dashboard";
export const SESSION_AUDIENCE = "rahul-roadways-dashboard";

export function getSessionCookieOptions(
  nodeEnv: string | undefined = process.env.NODE_ENV,
) {
  return {
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  };
}
