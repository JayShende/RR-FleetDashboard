import { describe, expect, it } from "vitest";

import {
  buildHistoryRangeQuerySearchParams,
  parseHistoryRangeQuerySearchParams,
} from "./history-range-query-params";

describe("parseHistoryRangeQuerySearchParams", () => {
  it("returns absent when no query params are present", () => {
    expect(parseHistoryRangeQuerySearchParams(new URLSearchParams())).toEqual({
      kind: "absent",
    });
  });

  it("returns ready when vehicle, from, and to are valid", () => {
    const result = parseHistoryRangeQuerySearchParams(
      new URLSearchParams({
        vehicle: "MH04LE8924",
        from: "2026-03-15T09:00",
        to: "2026-03-15T18:30",
      }),
    );

    expect(result).toEqual({
      kind: "ready",
      params: {
        vehicle: "MH04LE8924",
        from: "2026-03-15T09:00",
        to: "2026-03-15T18:30",
      },
    });
  });

  it("returns invalid when only some params are present", () => {
    const result = parseHistoryRangeQuerySearchParams(
      new URLSearchParams({
        vehicle: "MH04LE8924",
        from: "2026-03-15T09:00",
      }),
    );

    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") {
      expect(result.partial).toEqual({
        vehicle: "MH04LE8924",
        from: "2026-03-15T09:00",
      });
    }
  });

  it("returns invalid when timestamps are malformed", () => {
    const result = parseHistoryRangeQuerySearchParams(
      new URLSearchParams({
        vehicle: "MH04LE8924",
        from: "not-a-date",
        to: "2026-03-15T18:30",
      }),
    );

    expect(result.kind).toBe("invalid");
  });

  it("returns invalid when the range is reversed", () => {
    const result = parseHistoryRangeQuerySearchParams(
      new URLSearchParams({
        vehicle: "MH04LE8924",
        from: "2026-03-15T18:30",
        to: "2026-03-15T09:00",
      }),
    );

    expect(result.kind).toBe("invalid");
  });
});

describe("buildHistoryRangeQuerySearchParams", () => {
  it("round-trips trimmed values", () => {
    const built = buildHistoryRangeQuerySearchParams({
      vehicle: "  MH04LE8924 ",
      from: "2026-03-15T09:00",
      to: "2026-03-15T18:30",
    });

    expect(built.get("vehicle")).toBe("MH04LE8924");
    expect(built.get("from")).toBe("2026-03-15T09:00");
    expect(built.get("to")).toBe("2026-03-15T18:30");
  });
});