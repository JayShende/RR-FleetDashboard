/** @vitest-environment jsdom */
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { LoginForm } from "@/components/auth/login-form";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { FleetStatusLegend } from "@/components/maps/fleet-status-legend";
import { ApiError } from "@/components/shared/api-error";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
    push: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

describe("accessibility smoke checks", () => {
  it("login form has no serious axe violations", async () => {
    const { container } = render(<LoginForm />);
    const results = await axe(container, {
      rules: {
        // jsdom does not compute real colors; skip contrast in unit a11y.
        "color-contrast": { enabled: false },
      },
    });

    expect(
      results.violations.filter(
        (violation) =>
          violation.impact === "serious" || violation.impact === "critical",
      ),
    ).toEqual([]);
  });

  it("shared status and empty states have no serious axe violations", async () => {
    const { container } = render(
      <div>
        <StatusBadge statusCategory="RUNNING" />
        <StatusBadge statusCategory="IDLE" />
        <EmptyState
          title="No matching vehicles"
          description="No vehicles match the current filters."
        />
        <FleetStatusLegend />
        <ApiError
          error={{ code: "NETWORK_ERROR", message: "Fleetx could not be reached." }}
          onRetry={() => undefined}
        />
      </div>,
    );

    const results = await axe(container, {
      rules: {
        "color-contrast": { enabled: false },
      },
    });

    expect(
      results.violations.filter(
        (violation) =>
          violation.impact === "serious" || violation.impact === "critical",
      ),
    ).toEqual([]);
  });
});
