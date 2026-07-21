import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FleetxTokenCache } from "./token-cache";

describe("Fleetx token cache", () => {
  it("deduplicates simultaneous login requests", async () => {
    let loginCalls = 0;
    let resolveLogin: ((token: string) => void) | undefined;
    const login = new Promise<string>((resolve) => {
      resolveLogin = resolve;
    });
    const cache = new FleetxTokenCache(() => {
      loginCalls += 1;
      return login;
    });

    const requests = Array.from({ length: 20 }, () => cache.getToken());

    assert.equal(loginCalls, 1);
    resolveLogin?.("shared-token");
    assert.deepEqual(
      await Promise.all(requests),
      Array.from({ length: 20 }, () => "shared-token"),
    );
    assert.equal(await cache.getToken(), "shared-token");
    assert.equal(loginCalls, 1);
  });

  it("invalidates and reacquires a rejected analytics token", async () => {
    let loginCalls = 0;
    const cache = new FleetxTokenCache(async () => {
      loginCalls += 1;
      return `token-${loginCalls}`;
    });

    const firstToken = await cache.getToken();
    cache.invalidate(firstToken);
    const secondToken = await cache.getToken();

    assert.equal(firstToken, "token-1");
    assert.equal(secondToken, "token-2");
    assert.equal(loginCalls, 2);
  });

  it("does not let a stale 401 invalidate a newer token", async () => {
    let loginCalls = 0;
    const cache = new FleetxTokenCache(async () => {
      loginCalls += 1;
      return `token-${loginCalls}`;
    });

    const staleToken = await cache.getToken();
    cache.invalidate(staleToken);
    const currentToken = await cache.getToken();
    cache.invalidate(staleToken);

    assert.equal(await cache.getToken(), currentToken);
    assert.equal(loginCalls, 2);
  });

  it("clears a failed in-flight login so a later request can retry", async () => {
    let loginCalls = 0;
    const cache = new FleetxTokenCache(async () => {
      loginCalls += 1;
      if (loginCalls === 1) {
        throw new Error("redacted login failure");
      }

      return "recovered-token";
    });

    await assert.rejects(cache.getToken(), /redacted login failure/);

    assert.equal(await cache.getToken(), "recovered-token");
    assert.equal(loginCalls, 2);
  });
});
