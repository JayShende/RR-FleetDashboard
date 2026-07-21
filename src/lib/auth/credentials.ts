import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

import {
  getServerEnv,
  normalizeAdminEmail,
  type ParsedServerEnv,
} from "@/lib/env/server";

export class InvalidCredentialsError extends Error {
  readonly name = "InvalidCredentialsError";

  constructor() {
    super("Invalid email or password.");
  }
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function secureTextEqual(left: string, right: string): boolean {
  return timingSafeEqual(digest(left), digest(right));
}

export function credentialsAreValid(
  email: string,
  password: string,
  expected: Pick<ParsedServerEnv, "ADMIN_EMAIL" | "ADMIN_PASSWORD">,
): boolean {
  const emailMatches = secureTextEqual(
    normalizeAdminEmail(email),
    expected.ADMIN_EMAIL,
  );
  const passwordMatches = secureTextEqual(password, expected.ADMIN_PASSWORD);

  return emailMatches && passwordMatches;
}

export function verifyCredentials(email: string, password: string): string {
  const env = getServerEnv();

  if (!credentialsAreValid(email, password, env)) {
    throw new InvalidCredentialsError();
  }

  return env.ADMIN_EMAIL;
}
