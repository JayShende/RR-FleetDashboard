/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { StatusBadge } from "@/components/shared/status-badge";

describe("StatusBadge", () => {
  it("exposes a text label and does not rely on color alone", () => {
    render(<StatusBadge statusCategory="IDLE" />);

    expect(screen.getByText("Idle")).toBeInTheDocument();
  });
});
