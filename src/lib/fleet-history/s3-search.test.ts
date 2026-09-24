import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  fleetHistoryFileNameMatchesQuery,
  normalizeFleetHistorySearchQuery,
} from "./s3-search";

describe("fleet history nested search", () => {
  it("normalizes spaces and underscores out of the query", () => {
    assert.equal(normalizeFleetHistorySearchQuery("  MH 04_EY "), "mh04ey");
  });

  it("matches vehicle filenames inside nested date folders", () => {
    assert.equal(fleetHistoryFileNameMatchesQuery("MH04EY4947.json", "mh04"), true);
    assert.equal(fleetHistoryFileNameMatchesQuery("MH04EY4947.json", "MH 04 EY"), true);
    assert.equal(fleetHistoryFileNameMatchesQuery("MH48CB0069.json", "mh04"), false);
  });

  it("ignores queries shorter than two characters", () => {
    assert.equal(fleetHistoryFileNameMatchesQuery("MH04EY4947.json", "m"), false);
    assert.equal(fleetHistoryFileNameMatchesQuery("MH04EY4947.json", " "), false);
  });
});
