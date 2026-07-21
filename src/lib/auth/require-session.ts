import "server-only";

import { readSession, type DashboardSession } from "./session";

export class AuthenticationRequiredError extends Error {
  readonly name = "AuthenticationRequiredError";

  constructor() {
    super("Authentication required.");
  }
}

export async function requireSession(): Promise<DashboardSession> {
  const session = await readSession();

  if (!session) {
    throw new AuthenticationRequiredError();
  }

  return session;
}
