import { http, HttpResponse, delay } from "msw";
import { setupServer } from "msw/node";

import {
  FLEETX_TEST_BASE_URL,
  latestTripResponseFixture,
  liveFleetResponseFixture,
} from "./fixtures";

export type LoginOutcome = "success" | "unauthorized" | "forbidden" | "invalid";
export type AnalyticsAuthMode = "ok" | "once-401" | "always-401";

export interface FleetxMockState {
  loginCalls: number;
  analyticsCalls: number;
  loginOutcome: LoginOutcome;
  analyticsAuthMode: AnalyticsAuthMode;
  analytics401Remaining: number;
  delayMs: number;
  issuedTokens: string[];
}

export function createFleetxMockState(
  overrides: Partial<FleetxMockState> = {},
): FleetxMockState {
  return {
    loginCalls: 0,
    analyticsCalls: 0,
    loginOutcome: "success",
    analyticsAuthMode: "ok",
    analytics401Remaining: 0,
    delayMs: 0,
    issuedTokens: [],
    ...overrides,
  };
}

function nextToken(state: FleetxMockState): string {
  const token = `token-${state.issuedTokens.length + 1}`;
  state.issuedTokens.push(token);
  return token;
}

export function createFleetxHandlers(state: FleetxMockState) {
  return [
    http.post(`${FLEETX_TEST_BASE_URL}/api/v1/login`, async ({ request }) => {
      state.loginCalls += 1;

      if (state.delayMs > 0) {
        await delay(state.delayMs);
      }

      if (state.loginOutcome === "unauthorized") {
        return HttpResponse.json(
          {
            error: "invalid_grant",
            error_description: "sensitive upstream login body",
            access_token: "should-not-surface",
          },
          { status: 401 },
        );
      }

      if (state.loginOutcome === "forbidden") {
        return HttpResponse.json(
          { error: "access_denied", password: "leaked" },
          { status: 403 },
        );
      }

      if (state.loginOutcome === "invalid") {
        return HttpResponse.json(
          { access_token: "", diagnostic: "bad schema" },
          { status: 200 },
        );
      }

      const auth = request.headers.get("Authorization");
      if (!auth?.startsWith("Basic ")) {
        return HttpResponse.json({ error: "missing_basic" }, { status: 401 });
      }

      return HttpResponse.json({
        access_token: nextToken(state),
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "refresh-secret-must-not-leak",
        scope: "read",
        role: "ROLE_MANAGER",
        contact_roles: [],
        modules: ["analytics"],
      });
    }),

    http.get(`${FLEETX_TEST_BASE_URL}/api/v1/analytics/live`, async ({ request }) => {
      state.analyticsCalls += 1;

      if (state.delayMs > 0) {
        await delay(state.delayMs);
      }

      const auth = request.headers.get("Authorization");
      if (!auth?.startsWith("Bearer ")) {
        return new HttpResponse(null, { status: 401 });
      }

      if (state.analyticsAuthMode === "always-401") {
        return new HttpResponse(null, { status: 401 });
      }

      if (
        state.analyticsAuthMode === "once-401" &&
        state.analytics401Remaining > 0
      ) {
        state.analytics401Remaining -= 1;
        return new HttpResponse(null, { status: 401 });
      }

      return HttpResponse.json(liveFleetResponseFixture);
    }),

    http.get(
      `${FLEETX_TEST_BASE_URL}/api/v1/analytics/live/byNumber/:vehicleNumber`,
      ({ params }) => {
        state.analyticsCalls += 1;
        const vehicleNumber = String(params.vehicleNumber);

        if (vehicleNumber === "MISSING") {
          return HttpResponse.json(
            { error: "not_found", body: "sensitive" },
            { status: 404 },
          );
        }

        return HttpResponse.json({
          accountId: 10,
          vehicleId: 2141764,
          groupId: 20,
          vehicleNumber,
          vehicleName: "Truck 69",
          vehicleMake: "TATA",
          vehicleModel: "LPT 3518",
          vehicleYear: 2022,
          vehicleTypeValue: "Truck",
          fuelType: "DIESEL",
          driverId: 30,
          driverName: "Driver",
          speed: 10,
          status: "RUNNING",
          currentStatus: "RUNNING",
          latitude: 19.2172,
          longitude: 72.857,
          totalFuelConsumption: 90,
          totalOdometer: 49000,
          mileage: 5,
          lastUpdatedAt: "2026-07-21 14:58:14",
          lastStatusTime: "2026-07-21 14:57:00",
          lastAccOn: "2026-07-21 14:56:00",
          durationEngineOn: 60,
          otherAttributes: { motion: "true" },
        });
      },
    ),

    http.get(`${FLEETX_TEST_BASE_URL}/api/v1/trips/latest/`, ({ request }) => {
      state.analyticsCalls += 1;
      const url = new URL(request.url);
      const vehicleId = url.searchParams.get("vehicleId");
      const timeAfter = url.searchParams.get("timeAfter");

      if (vehicleId === "999") {
        return HttpResponse.json(
          { error: "no latest data", message: "sensitive trip body" },
          { status: 404 },
        );
      }

      if (timeAfter) {
        return HttpResponse.json(
          latestTripResponseFixture({ emptyRoutes: true }),
        );
      }

      return HttpResponse.json(latestTripResponseFixture());
    }),
  ];
}

export function createFleetxServer(state: FleetxMockState) {
  return setupServer(...createFleetxHandlers(state));
}
