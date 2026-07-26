import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  getFleetHistoryS3Config,
  normalizeFleetHistoryS3Prefix,
  requireFleetHistoryS3Config,
} from "./s3-config";
import { assertFleetHistoryS3KeyAllowed } from "./s3-storage";

describe("fleet history s3 config", () => {
  it("normalizes prefixes without leading or duplicate trailing slashes", () => {
    assert.equal(normalizeFleetHistoryS3Prefix("fleethistory"), "fleethistory/");
    assert.equal(normalizeFleetHistoryS3Prefix("/fleethistory/"), "fleethistory/");
  });

  it("returns null when required credentials are missing", () => {
    assert.equal(getFleetHistoryS3Config({}), null);
  });

  it("reads configured values from environment variables", () => {
    const config = getFleetHistoryS3Config({
      AWS_ACCESS_KEY_ID: "key",
      AWS_SECRET_ACCESS_KEY: "secret",
      FLEET_HISTORY_S3_BUCKET: "rahul-roadways-fleet-history",
      AWS_REGION: "ap-south-1",
      FLEET_HISTORY_S3_PREFIX: "fleethistory",
    });

    assert.deepEqual(config, {
      accessKeyId: "key",
      secretAccessKey: "secret",
      region: "ap-south-1",
      bucket: "rahul-roadways-fleet-history",
      prefix: "fleethistory/",
    });
  });

  it("throws when required credentials are missing", () => {
    assert.throws(() => requireFleetHistoryS3Config({}), /not configured/i);
  });
});

describe("fleet history s3 path validation", () => {
  it("rejects path traversal and out-of-root keys", () => {
    assert.throws(
      () => assertFleetHistoryS3KeyAllowed("../secrets", "fleethistory/"),
      /invalid s3 path/i,
    );
    assert.throws(
      () => assertFleetHistoryS3KeyAllowed("other/file.json", "fleethistory/"),
      /invalid s3 path/i,
    );
  });

  it("allows keys under the configured root prefix", () => {
    assert.doesNotThrow(() =>
      assertFleetHistoryS3KeyAllowed(
        "fleethistory/2026/07/2026-07-22/MH04EY4947.json",
        "fleethistory/",
      ),
    );
  });
});
