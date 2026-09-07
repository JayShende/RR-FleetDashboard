# Fleet Operations Dashboard — Implementation Modules

This document is the implementation source of truth for building the Rahul Roadways dashboard from start to finish. Complete modules in dependency order and do not implement features outside the verified scope.

Supporting references:

- Product scope: `[app_main.md](app_main.md)`
- Verified Fleetx behavior: `[api/fleetx-api.md](api/fleetx-api.md)`

## 1. Locked decisions

- Framework: Next.js 16 App Router, React 19, TypeScript, and Tailwind CSS 4.
- UI: shadcn/ui components with an operations-focused desktop and tablet layout.
- Authentication: one environment-configured user with an 8-hour JWT session.
- Login inputs: email and password.
- Credentials: `ADMIN_EMAIL` and plaintext `ADMIN_PASSWORD`, available only on the server.
- Session storage: signed JWT in an HttpOnly cookie; no local storage.
- Database: none in the MVP.
- Fleet data: Fleetx remains the source of truth for live telemetry and latest trips.
- Fleet history: append-only JSON day files under local `fleethistory/` for RUNNING and IDLE trucks; not stored in a database. Snapshots include `totalOdometer` when present on live telemetry.
- Current trip odometer: derived as live `totalOdometer − trip.sOdo` on truck detail.
- History km lookup: two IST timestamps on the already loaded day file; nearest snapshot to each time; kilometers = end odometer − start odometer.
- Fleet refresh: every 60 seconds.
- Selected truck/latest-trip refresh: every 30 seconds with incremental `timeAfter`.
- Maps: Mapbox for fleet markers and latest-trip route visualization.
- Export: current fleet snapshot CSV.
- Package manager: pnpm.



## 2. Scope guardrails



### Implement

- JWT login/logout and protected dashboard routes.
- Fleet overview counters and health summaries exposed by Fleetx.
- Live fleet map with marker clustering.
- Fleet search, filter, sorting, and CSV export.
- Detailed truck information using verified Fleetx fields.
- Latest-trip summary, start/end markers, travelled polyline, and route-point timeline.
- A separate current live-location marker from `liveData`.
- Fleetx-reported distance, fuel, mileage, duration, timestamps, odometer, and related values.
- Derived current trip odometer (`totalOdometer − sOdo`) and captured-snapshot odometer difference between two operator-selected IST timestamps.
- Missing-address, unknown-status, no-trip, inaccessible-vehicle, stale-data, timeout, and authentication-error states.
- Periodic fleet history capture for RUNNING and IDLE trucks with valid GPS, written to local `fleethistory/` storage as append-only JSONL day files.
- A standalone capture script invoked every 5 minutes by the host scheduler (for example Windows Task Scheduler).
- An upload-based history visualizer that replays captured JSONL/JSON day files using the existing route timeline, speed chart, and map components.



### Do not implement

- Planned destinations, planned routes, remaining distance, destination ETA, or route deviation.
- Fleetx API historical trip retention or multi-month Fleetx trip reports.
- Derived average speed, independently calculated GPS/route polyline distance, or independently calculated fuel usage.
- Active/completed labels inferred from `trip.status` or `haltTrip`.
- Alerts, geofences, maintenance workflows, or driver scorecards.
- Server-side browsing or download of `fleethistory/` from the dashboard UI.
- Database, cloud blob, or multi-truck/multi-day batch history storage in this module.
- Any client-side access to Fleetx credentials or bearer tokens.



## 3. Definition of a completed module

A module is complete only when:

1. Its listed dependencies are complete.
2. Its implementation tasks are finished.
3. Its acceptance criteria pass.
4. Relevant tests are added and passing, except for metadata-only modules (Module 00) where verification is manual until Module 24.
5. No new lint or TypeScript errors exist.
6. Secrets and sensitive Fleetx fields are not logged or exposed.
7. This document is updated if implementation details changed.



## 4. Dependency flow

```mermaid
flowchart TD
  M00[Module00Scope] --> M01[Module01Foundation]
  M01 --> M02[Module02Environment]
  M02 --> M03[Module03JWTCore]
  M03 --> M04[Module04AuthFlow]
  M04 --> M05[Module05DashboardShell]
  M02 --> M06[Module06FleetxContracts]
  M06 --> M07[Module07FleetxAuth]
  M07 --> M08[Module08FleetxClient]
  M08 --> M09[Module09Normalization]
  M09 --> M10[Module10FleetAPI]
  M05 --> M11[Module11Overview]
  M10 --> M11
  M11 --> M12[Module12FleetMap]
  M10 --> M13[Module13FleetExplorer]
  M13 --> M14[Module14CSVExport]
  M10 --> M15[Module15TruckLookup]
  M15 --> M16[Module16TruckDetail]
  M08 --> M17[Module17LatestTripAPI]
  M16 --> M18[Module18TripState]
  M17 --> M18
  M18 --> M19[Module19TripMap]
  M18 --> M20[Module20TripDetails]
  M12 --> M21[Module21Polling]
  M13 --> M21
  M19 --> M21
  M20 --> M21
  M21 --> M22[Module22Resilience]
  M22 --> M23[Module23Accessibility]
  M23 --> M24[Module24UnitTests]
  M24 --> M25[Module25IntegrationTests]
  M25 --> M26[Module26E2ETests]
  M26 --> M27[Module27Release]
  M08 --> M28[Module28FleetHistory]
  M20 --> M28
```





## 5. Implementation modules



### Module 00 — Scope lock and API traceability

**Goal:** Prevent unsupported Fleetx assumptions from entering the application.

**Dependencies:** None.

**Tasks:**

- Treat `app_main.md`, `api/fleetx-api.md`, and this file as required reading before implementation.
- Create a code comment or reference near Fleetx schemas pointing back to `context/api/fleetx-api.md`.
- Record unknown units and semantics in one exported metadata object for UI availability labels.
- Establish the rule that coordinates, not address strings, determine map placement.

**Acceptance criteria:**

- Every displayed Fleetx field is traceable to the API reference.
- No destination, ETA, history, or inferred trip-completion requirement exists in implementation tickets.

**Verification:**

- Manual review that every metadata entry traces to `context/api/fleetx-api.md`.
- Manual review that out-of-scope requirements are listed in `src/lib/fleetx/scope.ts`.
- Automated tests for this module are deferred to Module 24.

---



### Module 01 — Project foundation and shadcn/ui

**Goal:** Prepare the existing Next.js application for modular dashboard development.

**Dependencies:** Module 00.

**Primary files:**

- `components.json`
- `src/lib/utils.ts`
- `src/app/globals.css`
- `src/app/layout.tsx`
- `package.json`
- `tsconfig.json`

**Tasks:**

- Confirm the `@/*` alias resolves to `./src/*`.
- Initialize shadcn/ui in the existing project using CSS variables.
- Use shadcn's current default component foundation and keep components in `src/components/ui/`.
- Add only the initial primitives: Button, Card, Input, Label, Badge, Alert, Skeleton, Separator, Tooltip, Dropdown Menu, Select, Sheet, Scroll Area, Table, and Breadcrumb.
- Add Lucide icons through shadcn's normal dependency path.
- Install application dependencies:
  - `jose`
  - `zod`
  - `swr`
  - `mapbox-gl`
  - `react-map-gl`
  - `@tanstack/react-table`
- Add testing dependencies in their dedicated modules rather than prematurely.
- Replace starter metadata with Rahul Roadways dashboard metadata.
- Establish neutral operational design tokens with clear status colors, focus states, and readable density.

**Acceptance criteria:**

- The application builds after shadcn initialization.
- A sample shadcn Button and Card render correctly.
- Dark-mode implementation is not required, but all chosen tokens remain accessible in the default theme.
- No generated demo content remains on the home page.

---



### Module 02 — Environment contract and startup validation

**Goal:** Define and validate all runtime configuration without exposing secrets.

**Dependencies:** Module 01.

**Primary files:**

- `.env.example`
- `src/lib/env/server.ts`
- `src/lib/env/client.ts`

**Server-only variables:**

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `JWT_SECRET`
- `FLEETX_BASE_URL`
- `FLEETX_BASIC_AUTH`
- `FLEETX_USERNAME`
- `FLEETX_PASSWORD`
- `FLEETX_REQUEST_TIMEOUT_MS`

**Client-visible variable:**

- `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`

**Tasks:**

- Validate server variables with Zod in a server-only module.
- Require a high-entropy `JWT_SECRET` of at least 32 characters.
- Normalize `ADMIN_EMAIL` by trimming and lowercasing during comparison.
- Never import the server environment module into a Client Component.
- Validate the Mapbox public token separately.
- Add safe placeholder names to `.env.example`; never include working credentials.
- Document that `ADMIN_PASSWORD` is plaintext because this is the selected MVP design and must be protected by deployment-level secret management.
- Document that the Mapbox token must be URL-restricted.

**Acceptance criteria:**

- Missing configuration fails with a clear variable-name-only error.
- Error messages never print secret values.
- Browser bundles contain no `ADMIN_*` or `FLEETX_*` values.

---



### Module 03 — JWT session core

**Goal:** Implement reusable stateless session creation and verification.

**Dependencies:** Module 02.

**Primary files:**

- `src/lib/auth/session.ts`
- `src/lib/auth/credentials.ts`
- `src/lib/auth/constants.ts`
- `src/lib/auth/require-session.ts`

**JWT contract:**

```ts
interface DashboardSession {
  sub: string;
  email: string;
  role: "admin";
  iat: number;
  exp: number;
}
```

**Tasks:**

- Use `jose` to sign and verify JWTs with HS256.
- Set token expiry to 8 hours.
- Use a cookie such as `rr_session` with:
  - `httpOnly: true`
  - `secure: true` in production
  - `sameSite: "lax"`
  - `path: "/"`
  - `maxAge: 8 hours`
- Compare submitted credentials to environment credentials on the server.
- Use a fixed-length cryptographic comparison for the password even though the configured password is plaintext.
- Implement `createSession`, `readSession`, `requireSession`, and `deleteSession`.
- Return only generic invalid-credential errors.

**Acceptance criteria:**

- Valid credentials produce a verifiable 8-hour token.
- Invalid, altered, or expired tokens are rejected.
- The cookie is inaccessible to client JavaScript.
- Passwords and JWT values never appear in logs or error responses.

---



### Module 04 — Login, logout, and route protection

**Goal:** Deliver the complete user-facing authentication flow.

**Dependencies:** Module 03.

**Primary files:**

- `src/app/(auth)/login/page.tsx`
- `src/components/auth/login-form.tsx`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/proxy.ts`
- `src/app/page.tsx`

**Tasks:**

- Build the login page with a native form and shadcn Card, Input, Label, Button, and Alert.
- Validate email/password payloads with Zod.
- Add pending, invalid-credential, malformed-request, and server-error states.
- Set the JWT cookie only from the server login Route Handler.
- Delete the cookie from the logout Route Handler.
- Use Next.js 16 `proxy.ts` for optimistic redirects:
  - unauthenticated dashboard request → `/login`
  - authenticated `/login` request → `/dashboard`
- Verify the session again inside protected layouts and every Fleet API Route Handler; Proxy is not the only security boundary.
- Redirect `/` according to session state.
- Preserve only safe relative return URLs if return navigation is added.

**Acceptance criteria:**

- Correct credentials open the dashboard.
- Incorrect credentials reveal neither the expected email nor password.
- Logout clears the cookie and prevents protected access.
- Direct calls to protected application APIs return `401` without a valid JWT.

---



### Module 05 — Protected dashboard shell

**Goal:** Create the reusable authenticated application frame.

**Dependencies:** Module 04.

**Primary files:**

- `src/app/(dashboard)/layout.tsx`
- `src/components/layout/app-sidebar.tsx`
- `src/components/layout/app-header.tsx`
- `src/components/layout/user-menu.tsx`

**Tasks:**

- Add navigation for Overview and Fleet.
- Add Rahul Roadways identity, page title, session email, and logout control.
- Use a fixed sidebar on desktop and shadcn Sheet navigation on tablet.
- Reserve a consistent main-content region for loading and error states.
- Keep operational density high without reducing minimum interactive target sizes.

**Acceptance criteria:**

- All dashboard routes share the shell.
- Tablet navigation is usable without horizontal page overflow.
- Session email is read from the verified server session, not decoded by untrusted client code.

---



### Module 06 — Fleetx response contracts

**Goal:** Represent all observed Fleetx responses with tolerant runtime validation.

**Dependencies:** Module 02.

**Primary files:**

- `src/lib/fleetx/schemas/common.ts`
- `src/lib/fleetx/schemas/login.ts`
- `src/lib/fleetx/schemas/live-fleet.ts`
- `src/lib/fleetx/schemas/live-vehicle.ts`
- `src/lib/fleetx/schemas/latest-trip.ts`
- `src/lib/fleetx/types.ts`

**Tasks:**

- Implement Zod schemas for login, fleet live data, vehicle live data, latest-trip summary, route points, and Fleetx errors.
- Keep `address` optional.
- Keep `otherAttributes` open-ended.
- Preserve unknown response fields rather than failing on harmless additions.
- Model fleet timestamps and single-vehicle timestamps according to their observed differing types.
- Avoid closed enums for Fleetx statuses and route-point types.
- Export inferred TypeScript types from schemas.

**Acceptance criteria:**

- All verified sample shapes parse successfully.
- Missing optional addresses parse successfully.
- Unknown status strings and additional attributes do not break parsing.
- Structurally unsafe responses fail with a controlled schema error.

---



### Module 07 — Fleetx authentication and token cache

**Goal:** Authenticate to Fleetx entirely on the server.

**Dependencies:** Module 06.

**Primary files:**

- `src/lib/fleetx/auth.ts`
- `src/lib/fleetx/token-cache.ts`

**Tasks:**

- Send Fleetx login as `multipart/form-data` with Basic Authorization.
- Extract only `access_token` from the login response.
- Cache the token in process without assuming a verified expiry time.
- Deduplicate simultaneous login requests with a shared in-flight promise.
- Expose a method to invalidate the cached token after an analytics `401`.
- Never serialize the token into application responses.

**Acceptance criteria:**

- Concurrent requests produce at most one active Fleetx login call.
- A token can be invalidated and reacquired.
- Login responses and credentials are redacted from logs.

---



### Module 08 — Fleetx HTTP client and error model

**Goal:** Provide one safe request path for all Fleetx endpoints.

**Dependencies:** Module 07.

**Primary files:**

- `src/lib/fleetx/client.ts`
- `src/lib/fleetx/errors.ts`
- `src/lib/fleetx/request.ts`

**Tasks:**

- Implement:
  - `getRealtimeFleet()`
  - `getRealtimeVehicle(vehicleNumber)`
  - `getLatestTrip(vehicleId, timeAfter?)`
- Apply AbortSignal timeouts.
- URL-encode vehicle numbers.
- Validate `vehicleId` as a positive integer and `timeAfter` as a non-negative integer before sending requests.
- On analytics `401`, invalidate the token, authenticate, and retry exactly once.
- Do not repeatedly retry Fleetx login `401`/`403`.
- Convert timeout, network, schema, authentication, inaccessible vehicle, and no-latest-data failures into safe application errors.
- Ensure public errors contain no upstream credentials, tokens, or full Fleetx bodies.

**Acceptance criteria:**

- Every Fleetx call uses the shared request path.
- A `401` results in no more than one reauthentication attempt.
- A vehicle `404` remains distinguishable from authentication and network failures.

---



### Module 09 — Normalization and public view models

**Goal:** Return stable, minimal application data instead of raw Fleetx responses.

**Dependencies:** Module 08.

**Primary files:**

- `src/lib/fleetx/normalize/timestamps.ts`
- `src/lib/fleetx/normalize/status.ts`
- `src/lib/fleetx/normalize/location.ts`
- `src/lib/fleetx/view-models.ts`

**Tasks:**

- Normalize supported timestamp representations into ISO strings while retaining a safe unavailable state.
- Map known status values into UI categories while preserving the raw status.
- Add an `UNKNOWN` category fallback.
- Use address when present; otherwise format coordinates.
- Include only operationally required fields in browser-facing view models.
- Remove tokens, scope, IMEI, SIM, firmware, and raw device identifiers from public payloads.
- Preserve Fleetx-reported metrics without recalculating or relabelling unverified units.

**Acceptance criteria:**

- Browser payloads are smaller than raw Fleetx responses.
- Unknown status and missing-address records remain usable.
- Sensitive provider/device fields are absent from public responses.

---



### Module 10 — Protected fleet application APIs

**Goal:** Expose authenticated dashboard endpoints backed by the Fleetx client.

**Dependencies:** Modules 04 and 09.

**Primary files:**

- `src/app/api/fleet/live/route.ts`
- `src/app/api/fleet/vehicles/[vehicleNumber]/route.ts`
- `src/app/api/fleet/trips/latest/route.ts`
- `src/lib/api/responses.ts`
- `src/lib/cache/fleet-snapshot.ts`

**Tasks:**

- Require a verified application session in every handler.
- Add `GET /api/fleet/live`.
- Add `GET /api/fleet/vehicles/[vehicleNumber]`.
- Add `GET /api/fleet/trips/latest?vehicleId=...&timeAfter=...`.
- Return consistent JSON success/error envelopes.
- Add short-lived in-process fleet snapshot deduplication so concurrent overview components share one Fleetx request.
- Do not statically cache live Route Handlers.
- Add `Cache-Control: private, no-store` to sensitive operational responses unless a more specific safe policy is required.

**Acceptance criteria:**

- Unauthenticated requests return `401`.
- Invalid parameters return `400` before Fleetx is called.
- Fleetx tokens and raw sensitive fields never appear in responses.

---



### Module 11 — Fleet overview dashboard

**Goal:** Present the verified fleet-wide operational summary.

**Dependencies:** Modules 05 and 10.

**Primary files:**

- `src/app/(dashboard)/dashboard/page.tsx`
- `src/components/dashboard/overview-client.tsx`
- `src/components/dashboard/fleet-kpis.tsx`
- `src/components/dashboard/fuel-sensor-summary.tsx`

**Tasks:**

- Fetch the normalized fleet endpoint through one shared SWR resource.
- Display total, running, idle, parked, disconnected, unreachable, removed, no-power, and battery-discharged values.
- Display utilization, alarms, DTC, and Fleetx fuel-sensor counters.
- Display last successful refresh time and current refresh state.
- Use shadcn Card, Badge, Skeleton, Alert, and Tooltip components.
- Do not create trend indicators because the MVP does not retain historical snapshots.

**Acceptance criteria:**

- Cards use direct normalized Fleetx values.
- Unknown or unavailable values do not render as fabricated zeroes.
- One overview render does not trigger duplicate fleet endpoint calls.

---



### Module 12 — Live fleet Mapbox map

**Goal:** Visualize current vehicle coordinates efficiently.

**Dependencies:** Module 11.

**Primary files:**

- `src/components/maps/fleet-map.tsx`
- `src/components/maps/map-shell.tsx`
- `src/components/maps/fleet-popup.tsx`

**Tasks:**

- Load Mapbox only in a Client Component.
- Convert normalized vehicle coordinates to a GeoJSON source.
- Enable Mapbox source clustering for the expected fleet size.
- Style markers by normalized status category.
- On marker selection, show registration, status, speed, driver, location label, and telemetry time.
- Link selected markers to the detailed truck route using `vehicleId` and registration context.
- Skip invalid coordinates without failing the full map.
- Show an accessible non-map fallback link to the Fleet explorer.

**Acceptance criteria:**

- Valid fleet coordinates render without individual DOM markers for every truck.
- Clusters expand correctly.
- Missing addresses still show coordinate labels.
- Mapbox failures do not prevent use of the fleet table.

---



### Module 13 — Fleet explorer

**Goal:** Provide a detailed operational table for all current trucks.

**Dependencies:** Module 10.

**Primary files:**

- `src/app/(dashboard)/fleet/page.tsx`
- `src/components/fleet/fleet-table.tsx`
- `src/components/fleet/fleet-columns.tsx`
- `src/components/fleet/fleet-filters.tsx`

**Tasks:**

- Use shadcn Table patterns with TanStack Table.
- Add search across registration, vehicle name, driver, and available address.
- Add status and telemetry-freshness filters.
- Add sorting for registration, status, speed, odometer, reported mileage, and last update.
- Display registration, make/model, driver, raw/normalized status, speed, location, odometer, reported fuel consumption, reported mileage, and update time.
- Add pagination or efficient row rendering for approximately 338 vehicles.
- Make each row keyboard-accessible and link to the truck detail page.
- Keep filtering and sorting client-side over the shared current snapshot.

**Acceptance criteria:**

- Search, filter, sort, and pagination work together.
- Missing driver/address/metric fields display as unavailable.
- Selecting a row opens the correct truck detail route.

---



### Module 14 — Current fleet CSV export

**Goal:** Export the current normalized fleet snapshot.

**Dependencies:** Module 13.

**Primary files:**

- `src/app/api/fleet/export.csv/route.ts`
- `src/lib/csv/fleet-export.ts`
- `src/components/fleet/export-button.tsx`

**Tasks:**

- Require an authenticated session.
- Export only approved operational columns.
- Escape commas, quotes, newlines, and formula-leading characters safely.
- Use a timestamped filename.
- Set correct `Content-Type` and `Content-Disposition` headers.
- Do not export IMEI, SIM, device IDs, Fleetx tokens, or unrestricted `otherAttributes`.

**Acceptance criteria:**

- The CSV opens with one header row and one row per current vehicle.
- Special characters cannot break CSV structure or trigger spreadsheet formula injection.
- Export reflects a current snapshot and is not labelled as historical.

---



### Module 15 — Truck selection and live lookup

**Goal:** Resolve and load one truck's detailed current information.

**Dependencies:** Module 10.

**Primary files:**

- `src/app/(dashboard)/fleet/[vehicleId]/page.tsx`
- `src/components/fleet/truck-detail-client.tsx`
- `src/lib/fleet/selection.ts`

**Tasks:**

- Validate the route `vehicleId`.
- Resolve the selected vehicle from the current fleet snapshot.
- Use its registration number for the Fleetx by-number endpoint when a focused refresh is required.
- Handle stale links where the vehicle no longer exists in the current account snapshot.
- Preserve both numeric `vehicleId` and registration number without treating them as interchangeable API parameters.

**Acceptance criteria:**

- Valid selections load the matching truck.
- Invalid IDs produce a controlled not-found state.
- Registration values are trimmed and URL-encoded before focused Fleetx lookup.

---



### Module 16 — Detailed truck information

**Goal:** Display all useful verified fields for one truck without exposing sensitive data.

**Dependencies:** Module 15.

**Primary files:**

- `src/components/fleet/truck-header.tsx`
- `src/components/fleet/truck-identity.tsx`
- `src/components/fleet/truck-telemetry.tsx`
- `src/components/fleet/truck-device-attributes.tsx`

**Tasks:**

- Display registration, name, make, model, year, vehicle type, and fuel type.
- Display driver, current status, speed, coordinates/address, telemetry time, odometer, reported fuel consumption, reported mileage, and engine-on duration when available.
- Display approved optional battery, ignition, power, RSSI, and satellite values only when present.
- Label provider-specific optional values as reported device data.
- Never show IMEI, SIM, device ID, access token, or unrestricted raw attributes.

**Acceptance criteria:**

- Every visible value comes from a verified Fleetx field or safe formatter.
- Optional attributes disappear cleanly when absent.
- No sensitive operational identifiers are exposed.

---



### Module 17 — Latest-trip API orchestration

**Goal:** Safely fetch full and incremental latest-trip data.

**Dependencies:** Modules 08 and 10.

**Primary files:**

- `src/lib/fleetx/latest-trip-service.ts`
- `src/app/api/fleet/trips/latest/route.ts`

**Tasks:**

- Initial request: call Fleetx with `vehicleId` only.
- Incremental request: call Fleetx with `vehicleId` and the last processed `serverTime`.
- Return normalized trip summary, normalized route points, and normalized `liveData`.
- Preserve empty `routes` while still returning `trip` and `liveData`.
- Map unknown vehicle/no-latest-data `404` to a controlled application response.
- Do not server-cache a full trip response as if it were static.

**Acceptance criteria:**

- Initial response contains the full currently available latest-trip route.
- Incremental response can contain no points without losing trip/live data.
- Invalid IDs never reach Fleetx.

---



### Module 18 — Client latest-trip state and route merging

**Goal:** Maintain a correct travelled route across incremental polls.

**Dependencies:** Modules 16 and 17.

**Primary files:**

- `src/hooks/use-latest-trip.ts`
- `src/lib/trips/merge-route-points.ts`
- `src/lib/trips/route-point-key.ts`

**Tasks:**

- Fetch the full route on initial truck selection.
- Determine the next `timeAfter` from the greatest validated `serverTime`.
- Deduplicate points using a stable compound key.
- Sort points by validated timestamp/server time before rendering.
- If `tripId` changes, clear old route points and initialize the new latest trip.
- Abort stale requests when the selected truck changes.
- Keep trip summary and live location when incremental routes are empty.

**Acceptance criteria:**

- Duplicate or out-of-order points do not corrupt the path.
- Changing trucks cannot mix route points.
- Changing `tripId` cannot connect two trips with one polyline.

---



### Module 19 — Latest-trip and live-location map

**Goal:** Show the API-supported trip map without implying a planned route.

**Dependencies:** Module 18.

**Primary files:**

- `src/components/maps/trip-map.tsx`
- `src/components/maps/trip-marker-popup.tsx`
- `src/lib/maps/trip-geojson.ts`

**Tasks:**

- Draw the travelled polyline from ordered Fleetx route points.
- Show the trip start marker using `sLat` and `sLon`.
- Show the latest-trip end marker using `eLat` and `eLon`.
- Show the separate current marker using `liveData.latitude` and `liveData.longitude`.
- Visually distinguish the current marker from the latest-trip endpoint.
- Fit bounds to valid route points and markers without excessive re-centering on every poll.
- On route-point selection, show API-reported timestamp, speed, status, and coordinates.
- Never label the end marker as a planned destination.

**Acceptance criteria:**

- The map displays the latest-trip path and current live location separately.
- Empty routes still permit start/end/current markers when coordinates exist.
- The UI contains no ETA, remaining-distance, or planned-route language.

---



### Module 20 — Latest-trip summary and route timeline

**Goal:** Present verified latest-trip fields and route-point details.

**Dependencies:** Module 18.

**Primary files:**

- `src/components/fleet/trip-summary.tsx`
- `src/components/fleet/trip-metrics.tsx`
- `src/components/fleet/route-timeline.tsx`

**Tasks:**

- Display start/end addresses or coordinates.
- Display `sDate`, `eDate`, `tOdo`, `tFuel`, `mileage`, `duration`, `sOdo`, `eOdo`, `sFuel`, `eFuel`, score, alarms, and DTC when available.
- Keep unverified units neutral; use labels such as “Reported distance” rather than asserting unsupported units.
- Display route points with reported time, speed, status, and coordinates.
- Use efficient rendering for large route arrays.
- Do not infer active/completed state from `status` or `haltTrip`.

**Acceptance criteria:**

- No derived metrics are presented as Fleetx facts.
- Missing values display as unavailable.
- Route timeline remains usable with approximately 1,000 points.

---



### Module 21 — Polling and freshness

**Goal:** Refresh live data predictably without excessive Fleetx traffic.

**Dependencies:** Modules 12, 13, 19, and 20.

**Primary files:**

- `src/lib/swr/config.ts`
- `src/components/providers.tsx`
- `src/components/shared/refresh-status.tsx`

**Tasks:**

- Configure one shared SWR provider.
- Poll the fleet snapshot every 60 seconds.
- Poll the selected latest trip every 30 seconds.
- Pause or reduce polling when the browser tab is hidden if operationally acceptable, then revalidate on focus.
- Prevent independent components from creating duplicate polling loops.
- Show last successful refresh and refreshing state.
- Keep previous valid data visible during transient refresh errors.

**Acceptance criteria:**

- Overview cards, map, and table share one fleet resource.
- Only the selected truck uses latest-trip polling.
- Polling stops when the relevant component unmounts.

---



### Module 22 — Error, empty, and privacy states

**Goal:** Make all verified failure conditions understandable and safe.

**Dependencies:** Module 21.

**Primary files:**

- `src/components/shared/api-error.tsx`
- `src/components/shared/empty-state.tsx`
- `src/components/shared/stale-data-badge.tsx`
- `src/app/(dashboard)/error.tsx`
- `src/app/(dashboard)/loading.tsx`

**Tasks:**

- Implement controlled states for:
  - Fleetx configuration/authentication failure
  - application session expiry
  - timeout/network failure
  - inaccessible or missing vehicle
  - no latest trip
  - empty incremental routes
  - missing address
  - stale telemetry
  - invalid upstream response
- Keep secrets and raw upstream bodies out of user-visible errors.
- Show retry controls only for recoverable failures.
- Do not clear previously valid UI data because one incremental refresh failed.

**Acceptance criteria:**

- Every documented Fleetx failure has a deliberate UI response.
- Errors are actionable without leaking sensitive information.

---



### Module 23 — Desktop/tablet responsiveness and accessibility

**Goal:** Make the operations UI usable on desktop and tablet with keyboard and assistive technology.

**Dependencies:** Module 22.

**Tasks:**

- Verify layouts at representative desktop and tablet widths.
- Use Sheet navigation on constrained widths.
- Keep tables horizontally contained with explicit overflow behavior.
- Provide accessible labels for icon-only controls.
- Ensure filters, table rows, map fallbacks, popups, login, and logout work with keyboard navigation.
- Preserve visible focus indicators.
- Meet WCAG AA contrast for text and status indicators.
- Do not rely only on color to convey truck status.

**Acceptance criteria:**

- No unintended page-level horizontal overflow at supported widths.
- Core workflows are keyboard-operable.
- Automated accessibility checks have no serious violations.

---



### Module 24 — Unit test foundation and coverage

**Goal:** Test pure behavior and UI state transitions quickly.

**Dependencies:** Module 23.

**Primary files:**

- `vitest.config.ts`
- `src/test/setup.ts`
- colocated `*.test.ts` and `*.test.tsx` files

**Tasks:**

- Install and configure Vitest, jsdom, Testing Library, and `@testing-library/jest-dom`.
- Test:
  - environment validation without exposing values
  - JWT creation, expiry, alteration, and deletion
  - credential comparison
  - Fleetx schemas
  - timestamp normalization
  - status fallback
  - location fallback
  - route merge, deduplication, ordering, and trip reset
  - CSV escaping and formula-injection protection
  - filters and unavailable-value rendering
- Add `test` and `test:watch` scripts.

**Acceptance criteria:**

- Critical auth, normalization, merge, and export utilities have deterministic tests.
- Tests require no live Fleetx or Mapbox credentials.

---



### Module 25 — Fleetx integration tests

**Goal:** Verify server behavior against controlled Fleetx responses.

**Dependencies:** Module 24.

**Tasks:**

- Use mocked HTTP responses or MSW in Node mode.
- Test:
  - successful multipart login
  - token reuse and concurrent login deduplication
  - analytics `401` followed by one successful retry
  - repeated `401` stopping after one retry
  - login `401`/`403`
  - request timeout
  - live-fleet normalization
  - missing address and unknown status
  - by-number `404`
  - full latest-trip request
  - incremental `timeAfter` request
  - empty routes with preserved trip/live data
  - invalid upstream schema
- Verify redaction by inspecting returned errors and captured logs.

**Acceptance criteria:**

- Integration tests cover every documented endpoint and primary error class.
- No test contacts the live Fleetx service.

---



### Module 26 — End-to-end workflows

**Goal:** Verify the complete application from a user's perspective.

**Dependencies:** Module 25.

**Primary files:**

- `playwright.config.ts`
- `e2e/auth.spec.ts`
- `e2e/dashboard.spec.ts`
- `e2e/fleet.spec.ts`
- `e2e/truck-trip.spec.ts`

**Tasks:**

- Install Playwright and run the application with test-only environment credentials.
- Stub application/Fleetx boundaries with deterministic fixtures.
- Test:
  - unauthenticated redirects
  - invalid and valid login
  - logout and expired session
  - overview metrics
  - fleet search/filter/sort
  - truck detail navigation
  - latest-trip map start/end/current semantics
  - incremental route update
  - empty-route and no-trip states
  - CSV download
  - desktop and tablet viewport smoke tests

**Acceptance criteria:**

- All critical user workflows pass in CI-compatible headless mode.
- Tests assert that unsupported ETA/destination labels are absent.

---



### Module 27 — Production readiness and handoff

**Goal:** Produce a secure, documented, buildable release.

**Dependencies:** Module 26.

**Primary files:**

- `README.md`
- `.env.example`
- deployment documentation
- `package.json`

**Tasks:**

- Document pnpm setup, shadcn setup, environment variables, login configuration, Mapbox token restrictions, Fleetx credential rotation, and startup commands.
- Document that plaintext `ADMIN_PASSWORD` must be stored as a deployment secret and never committed.
- Add scripts for lint, type checking, unit tests, integration tests, end-to-end tests, and production build.
- Verify:
  - `pnpm lint`
  - `pnpm exec tsc --noEmit`
  - unit/integration tests
  - Playwright tests
  - `pnpm build`
- Confirm production HTTPS before relying on the Secure session cookie.
- Review browser bundles and network responses for secret leakage.
- Record the known API limitations from `app_main.md`.

**Acceptance criteria:**

- A clean checkout can be configured and run from documentation.
- All quality commands pass.
- No credentials are committed.
- The delivered UI implements only the locked API-supported scope.

---



### Module 28 — Fleet history capture and visualizer

**Goal:** Persist periodic GPS snapshots for RUNNING and IDLE trucks to local disk and provide an upload-based history visualizer in the dashboard.

**Dependencies:** Modules 08, 09, 19, and 20.

**Primary files:**

- `src/lib/fleet-history/types.ts`
- `src/lib/fleet-history/paths.ts`
- `src/lib/fleet-history/capture.ts`
- `src/lib/fleet-history/storage.ts`
- `src/lib/fleet-history/parse-upload.ts`
- `src/lib/fleet-history/to-route-points.ts`
- `src/lib/fleet-history/to-trip-summary.ts`
- `scripts/capture-fleet-history.ts`
- `src/app/(dashboard)/fleet/history/page.tsx`
- `src/components/fleet/history-visualizer-client.tsx`
- `src/components/fleet/history-upload.tsx`
- `src/lib/layout/navigation.ts`
- `.env.example`
- `.gitignore`
- `context/app_main.md`
- `src/lib/fleetx/scope.ts`

**Storage layout:**

```text
fleethistory/
  {year}/
    {MM}/
      {YYYY-MM-DD}/
        {vehicleNumber}.jsonl
```

**Snapshot contract:**

```ts
interface FleetHistorySnapshot {
  capturedAt: string;
  vehicleId: number;
  vehicleNumber: string;
  latitude: number;
  longitude: number;
  speed: number;
  rawStatus: string;
  statusCategory: VehicleStatusCategory;
  address: string | null;
  driverName: string;
  lastUpdatedAt: string | null;
}
```

**Tasks:**

- Update `app_main.md`, this file, and `src/lib/fleetx/scope.ts` so local fleet history capture and upload-based replay are in scope.
- Implement capture logic that reuses `getFleetSnapshot()` and filters trucks where `currentStatusCategory` is `RUNNING` or `IDLE` and coordinates are valid.
- Map each captured truck to `FleetHistorySnapshot`.
- Resolve storage paths using IST calendar dates and optional `FLEET_HISTORY_ROOT` (default `./fleethistory`).
- Sanitize `vehicleNumber` for filesystem safety before writing `{vehicleNumber}.jsonl`.
- Append one compact JSON object plus newline per capture tick with `fs.appendFile`; create date directories as needed.
- Return a per-run summary `{ captured, skipped, errors }` and log it from the script.
- Add `scripts/capture-fleet-history.ts` that loads env from `.env.local`, runs one capture tick, and exits for host scheduler use every 5 minutes.
- Add `pnpm capture:fleet-history` using `tsx`.
- Implement upload parsing for `.jsonl` (primary) and `.json` array files with Zod validation and clear user-facing errors.
- Adapt validated snapshots to sorted `RoutePointViewModel[]` and a minimal synthetic `LatestTripSummaryViewModel` for map start/end markers.
- Add `/fleet/history` with sidebar navigation, client-side file upload only, truck metadata header, and reuse of `RouteTimeline` and `TripMap`.
- Add `fleethistory/` to `.gitignore`.
- Document Windows Task Scheduler setup in README or deployment notes:
  - Program: `pnpm`
  - Arguments: `capture:fleet-history`
  - Start in: project root
  - Trigger: every 5 minutes
- Add unit tests for path resolution, filename sanitization, JSONL append, capture filter, upload parse, and route adapters without live Fleetx calls.

**Acceptance criteria:**

- `pnpm capture:fleet-history` creates or appends `fleethistory/{year}/{MM}/{YYYY-MM-DD}/{vehicleNumber}.jsonl` for each RUNNING or IDLE truck with valid GPS.
- A second run on the same day appends a new line without corrupting prior data.
- Trucks that are not RUNNING or IDLE produce no file for that day.
- Uploading a day file on `/fleet/history` renders the timeline table, speed chart, and travelled map path.
- Invalid uploads show a clear validation error; secrets never appear in UI or logs.
- Live dashboard polling intervals remain unchanged (60s fleet / 30s latest trip).
- Module progress tracker and related docs are updated; no new lint or TypeScript errors exist.

**Verification:**

- Unit tests for fleet-history utilities.
- Manual verification of one capture run and one JSONL upload replay.
- Manual verification of Task Scheduler documentation.

---

### Module 29 — Current trip odometer and history timestamp lookup

**Goal:** Show derived current-trip kilometers on truck detail, and let operators select two IST timestamps on a loaded history file to see kilometers traveled from captured odometer readings.

**Dependencies:** Modules 16, 20, and 28.

**Locked decisions:**

| Topic | Choice |
|-------|--------|
| Placement | Truck detail (current trip odometer) and fleet history replay (two-timestamp lookup). Timestamp lookup needs a loaded day file, so it is not offered on truck detail. |
| Current trip odometer | Live `totalOdometer` minus latest-trip `sOdo`. Unavailable if either value is missing/non-finite or the difference is negative. |
| Timestamp result | Two timestamps: kilometers traveled = nearest-end odometer − nearest-start odometer. |
| Data source | Only the history file already loaded/uploaded (or opened from S3) on `/fleet/history`. No extra live Fleetx or S3 range query. |
| Match strategy | Nearest snapshot by absolute `capturedAt` delta. Ties prefer the earlier snapshot. |
| Timezone | Operator picker is IST (`Asia/Kolkata`). `datetime-local` values are interpreted as IST wall clock, not the browser timezone. |

**Primary files:**

- `src/lib/fleet/current-trip-odometer.ts`
- `src/lib/fleet-history/types.ts`
- `src/lib/fleet-history/capture.ts`
- `src/lib/fleet-history/ist-datetime.ts`
- `src/lib/fleet-history/odometer-lookup.ts`
- `src/components/fleet/trip-metrics.tsx`
- `src/components/fleet/truck-detail-client.tsx`
- `src/components/fleet/history-odometer-lookup.tsx`
- `src/components/fleet/history-replay-view.tsx`

**Tasks:**

- [x] Persist optional `totalOdometer` on captured snapshots; accept `totalOdometer` or `odometer` when parsing day files.
- [x] Derive and display current trip odometer on the truck-detail trip metrics card.
- [x] Add IST start/end datetime controls on history replay; compute nearest-snapshot odometer difference client-side.
- [x] Unit-test derivation, IST parse/format, nearest match, missing odometer, reversed range, and parse of alias field names.

**Acceptance criteria:**

- Truck detail Trip tab shows Current trip odometer when live total odometer and trip start odometer are usable.
- After a day file is loaded on Fleet history, selecting start and end IST times shows matched snapshot times, odometer readings, and kilometers traveled.
- Files without odometer still replay; the lookup explains that odometer is unavailable.
- No new Fleetx or S3 APIs for this lookup. No GPS polyline distance.

**Verification:**

- Unit tests for current-trip derivation and history odometer lookup.
- Manual check of truck detail and fleet history after loading a file that includes odometer.

---



## 6. Module progress tracker

Update each item only after its acceptance criteria pass.

- [x] Module 00 — Scope lock and API traceability
- [x] Module 01 — Project foundation and shadcn/ui
- [x] Module 02 — Environment contract and startup validation
- [x] Module 03 — JWT session core
- [x] Module 04 — Login, logout, and route protection
- [x] Module 05 — Protected dashboard shell
- [x] Module 06 — Fleetx response contracts
- [x] Module 07 — Fleetx authentication and token cache
- [x] Module 08 — Fleetx HTTP client and error model
- [x] Module 09 — Normalization and public view models
- [x] Module 10 — Protected fleet application APIs
- [x] Module 11 — Fleet overview dashboard
- [x] Module 12 — Live fleet Mapbox map
- [x] Module 13 — Fleet explorer
- [x] Module 14 — Current fleet CSV export
- [x] Module 15 — Truck selection and live lookup
- [x] Module 16 — Detailed truck information
- [x] Module 17 — Latest-trip API orchestration
- [x] Module 18 — Client latest-trip state and route merging
- [x] Module 19 — Latest-trip and live-location map
- [x] Module 20 — Latest-trip summary and route timeline
- [x] Module 21 — Polling and freshness
- [x] Module 22 — Error, empty, and privacy states
- [x] Module 23 — Desktop/tablet responsiveness and accessibility
- [x] Module 24 — Unit test foundation and coverage
- [x] Module 25 — Fleetx integration tests
- [ ] Module 26 — End-to-end workflows
- [ ] Module 27 — Production readiness and handoff
- [x] Module 28 — Fleet history capture and visualizer
- [x] Module 29 — Current trip odometer and history timestamp lookup



## 7. Final release checklist

- [ ] The application accepts only the configured environment email/password.
- [ ] The JWT expires after 8 hours and is stored only in an HttpOnly cookie.
- [ ] All dashboard pages and fleet APIs verify the application session.
- [ ] Fleetx credentials and tokens remain server-only.
- [ ] The fleet overview refreshes every 60 seconds.
- [ ] Only the selected truck's latest trip refreshes every 30 seconds.
- [ ] Incremental route points are deduplicated and ordered.
- [ ] Latest-trip end and current live location are visually distinct.
- [ ] No planned destination, remaining distance, or ETA is shown.
- [ ] Fleet history capture writes append-only JSONL day files for RUNNING and IDLE trucks only.
- [ ] History visualizer replays uploaded JSONL/JSON day files without server-side filesystem browsing.
- [ ] Only Fleetx-reported metrics are displayed.
- [ ] Current fleet CSV export excludes sensitive fields.
- [ ] Desktop and tablet workflows pass.
- [ ] Lint, types, tests, and production build pass.