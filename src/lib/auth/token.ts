import "server-only";

import { SignJWT, jwtVerify } from "jose";

import { normalizeAdminEmail } from "@/lib/env/validation";

import {
  SESSION_ALGORITHM,
  SESSION_AUDIENCE,
  SESSION_DURATION_SECONDS,
  SESSION_ISSUER,
} from "./constants";

export interface DashboardSession {
  sub: string;
  email: string;
  role: "admin";
  iat: number;
  exp: number;
}

function encodeSecret(secret: string): Uint8Array {
  if (secret.length < 32) {
    throw new Error("JWT secret must be at least 32 characters.");
  }

  return new TextEncoder().encode(secret);
}

function isDashboardSession(value: unknown): value is DashboardSession {
  if (!value || typeof value !== "object") {
    return false;
  }

  const session = value as Partial<DashboardSession>;

  return (
    typeof session.sub === "string" &&
    typeof session.email === "string" &&
    session.sub === session.email &&
    session.email === normalizeAdminEmail(session.email) &&
    session.role === "admin" &&
    typeof session.iat === "number" &&
    Number.isInteger(session.iat) &&
    typeof session.exp === "number" &&
    Number.isInteger(session.exp) &&
    session.exp === session.iat + SESSION_DURATION_SECONDS
  );
}

export async function signSessionToken(
  email: string,
  secret: string,
  now: Date = new Date(),
): Promise<string> {
  const normalizedEmail = normalizeAdminEmail(email);
  const issuedAt = Math.floor(now.getTime() / 1000);

  return new SignJWT({
    email: normalizedEmail,
    role: "admin",
  })
    .setProtectedHeader({ alg: SESSION_ALGORITHM, typ: "JWT" })
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setSubject(normalizedEmail)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_DURATION_SECONDS)
    .sign(encodeSecret(secret));
}

export async function verifySessionToken(
  token: string,
  secret: string,
  now: Date = new Date(),
): Promise<DashboardSession | null> {
  const encodedSecret = encodeSecret(secret);

  try {
    const { payload } = await jwtVerify(token, encodedSecret, {
      algorithms: [SESSION_ALGORITHM],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
      currentDate: now,
      requiredClaims: ["sub", "email", "role", "iat", "exp"],
    });
    console.log("payload",payload);
    console.log("isDashboardSession",isDashboardSession(payload));
    return isDashboardSession(payload) ? payload : null;
  } catch(error) {
    console.log("error",error);
    return null;
  }
}
