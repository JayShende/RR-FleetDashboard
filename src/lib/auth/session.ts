import "server-only";

import { cookies } from "next/headers";

import { getServerEnv } from "@/lib/env/server";

import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
} from "./constants";
import {
  signSessionToken,
  verifySessionToken,
  type DashboardSession,
} from "./token";

export {
  signSessionToken,
  verifySessionToken,
  type DashboardSession,
} from "./token";

export async function createSession(email: string, secret: string): Promise<void> {
  const env = getServerEnv();
  const token = await signSessionToken(email, secret);
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
}

export async function readSession(): Promise<DashboardSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const env = getServerEnv();
  const session = await verifySessionToken(token, env.JWT_SECRET);

  return session?.email === env.ADMIN_EMAIL ? session : null;
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(),
    expires: new Date(0),
    maxAge: 0,
  });
}
