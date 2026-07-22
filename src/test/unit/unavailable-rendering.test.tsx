/** @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TruckDetailField } from "@/components/fleet/truck-detail-field";
import { UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";

describe("unavailable value rendering", () => {
  it("renders the shared unavailable label for missing metrics", () => {
    render(
      <dl>
        <TruckDetailField label="Speed" value={UNAVAILABLE_METRIC_LABEL} />
      </dl>,
    );

    expect(screen.getByText("Speed")).toBeInTheDocument();
    expect(screen.getByText(UNAVAILABLE_METRIC_LABEL)).toBeInTheDocument();
  });
});
