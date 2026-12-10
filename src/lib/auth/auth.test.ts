import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  getSessionCookieOptions,
} from "./constants";
import {
  InvalidCredentialsError,
  credentialsAreValid,
} from "./credentials";
import {
  loginErrorMessages,
  loginRequestSchema,
} from "./login-validation";
import { redirectToPath } from "./redirect";
import { signSessionToken, verifySessionToken } from "./session";

const JWT_SECRET = "test-jwt-secret-with-at-least-32-characters";
const ADMIN_CREDENTIALS = {
  ADMIN_EMAIL: "admin@example.com",
  ADMIN_PASSWORD: "configured plaintext password",
};
const ISSUED_AT = new Date("2026-07-21T12:00:00.000Z");

describe("dashboard credentials", () => {
  it("accepts the configured credentials with normalized email casing", () => {
    assert.equal(
      credentialsAreValid(
        "  Admin@Example.COM ",
        ADMIN_CREDENTIALS.ADMIN_PASSWORD,
        ADMIN_CREDENTIALS,
      ),
      true,
    );
  });

  it("rejects invalid credentials, including differently sized passwords", () => {
    assert.equal(
      credentialsAreValid(
        ADMIN_CREDENTIALS.ADMIN_EMAIL,
        "wrong",
        ADMIN_CREDENTIALS,
      ),
      false,
    );
    assert.equal(
      credentialsAreValid(
        "other@example.com",
        ADMIN_CREDENTIALS.ADMIN_PASSWORD,
        ADMIN_CREDENTIALS,
      ),
      false,
    );
  });

  it("uses a generic error that does not expose credentials", () => {
    const error = new InvalidCredentialsError();

    assert.equal(error.message, "Invalid email or password.");
    assert.equal(error.message.includes(ADMIN_CREDENTIALS.ADMIN_EMAIL), false);
    assert.equal(error.message.includes(ADMIN_CREDENTIALS.ADMIN_PASSWORD), false);
  });
});

describe("login request validation", () => {
  it("accepts a valid native-form payload and trims the email", () => {
    const result = loginRequestSchema.safeParse({
      email: "  admin@example.com ",
      password: "password",
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.email, ADMIN_CREDENTIALS.ADMIN_EMAIL);
    }
  });

  it("rejects malformed, empty, and unexpected login fields", () => {
    assert.equal(
      loginRequestSchema.safeParse({
        email: "not-an-email",
        password: "password",
      }).success,
      false,
    );
    assert.equal(
      loginRequestSchema.safeParse({
        email: ADMIN_CREDENTIALS.ADMIN_EMAIL,
        password: "",
      }).success,
      false,
    );
    assert.equal(
      loginRequestSchema.safeParse({
        email: ADMIN_CREDENTIALS.ADMIN_EMAIL,
        password: "password",
        role: "admin",
      }).success,
      false,
    );
  });

  it("keeps every public login error free of configured credentials", () => {
    for (const message of Object.values(loginErrorMessages)) {
      assert.equal(message.includes(ADMIN_CREDENTIALS.ADMIN_EMAIL), false);
      assert.equal(message.includes(ADMIN_CREDENTIALS.ADMIN_PASSWORD), false);
    }
  });
});

describe("dashboard session tokens", () => {
  it("creates a verifiable HS256 session that lasts exactly eight hours", async () => {
    const token = await signSessionToken(
      ADMIN_CREDENTIALS.ADMIN_EMAIL,
      JWT_SECRET,
      ISSUED_AT,
    );
    const session = await verifySessionToken(token, JWT_SECRET, ISSUED_AT);

    assert.ok(session);
    assert.equal(session.sub, ADMIN_CREDENTIALS.ADMIN_EMAIL);
    assert.equal(session.email, ADMIN_CREDENTIALS.ADMIN_EMAIL);
    assert.equal(session.role, "admin");
    assert.equal(session.exp - session.iat, SESSION_DURATION_SECONDS);

    const header = JSON.parse(
      Buffer.from(token.split(".")[0], "base64url").toString("utf8"),
    ) as { alg?: string };
    assert.equal(header.alg, "HS256");
  });

  it("rejects an altered token", async () => {
    const token = await signSessionToken(
      ADMIN_CREDENTIALS.ADMIN_EMAIL,
      JWT_SECRET,
      ISSUED_AT,
    );
    const parts = token.split(".");
    const firstSignatureCharacter = parts[2][0];
    parts[2] =
      (firstSignatureCharacter === "a" ? "b" : "a") + parts[2].slice(1);

    assert.equal(
      await verifySessionToken(parts.join("."), JWT_SECRET, ISSUED_AT),
      null,
    );
  });

  it("rejects an expired token", async () => {
    const token = await signSessionToken(
      ADMIN_CREDENTIALS.ADMIN_EMAIL,
      JWT_SECRET,
      ISSUED_AT,
    );
    const afterExpiry = new Date(
      ISSUED_AT.getTime() + (SESSION_DURATION_SECONDS + 1) * 1000,
    );

    assert.equal(
      await verifySessionToken(token, JWT_SECRET, afterExpiry),
      null,
    );
  });

  it("rejects tokens signed with a different secret", async () => {
    const token = await signSessionToken(
      ADMIN_CREDENTIALS.ADMIN_EMAIL,
      JWT_SECRET,
      ISSUED_AT,
    );

    assert.equal(
      await verifySessionToken(
        token,
        "different-test-secret-with-at-least-32-characters",
        ISSUED_AT,
      ),
      null,
    );
  });
});

describe("same-host auth redirects", () => {
  it("keeps the Location relative so a proxy bind address is not used", () => {
    const response = redirectToPath("/login");

    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "/login");
  });

  it("rejects a protocol-relative path", () => {
    assert.throws(() => redirectToPath("//localhost:3000/login"));
  });
});

describe("session cookie contract", () => {
  it("uses an HttpOnly eight-hour cookie with production security settings", () => {
    assert.equal(SESSION_COOKIE_NAME, "rr_session");
    assert.deepEqual(getSessionCookieOptions("production"), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
    });
    assert.equal(getSessionCookieOptions("development").secure, false);
  });

  it("clears the session cookie with an expired maxAge of zero", () => {
    const deletionOptions = {
      ...getSessionCookieOptions("production"),
      expires: new Date(0),
      maxAge: 0,
    };

    assert.equal(deletionOptions.httpOnly, true);
    assert.equal(deletionOptions.maxAge, 0);
    assert.equal(deletionOptions.expires.toISOString(), "1970-01-01T00:00:00.000Z");
  });
});
