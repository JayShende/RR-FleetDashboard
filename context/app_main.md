# Fleet Operations Dashboard

This document defines the product scope for the Rahul Roadways fleet operations dashboard. The module-by-module implementation source of truth is [`implementation_modules.md`](implementation_modules.md), while API behavior and field-level details remain documented in [`context/api/fleetx-api.md`](api/fleetx-api.md).

## Product goal

Build a secure, desktop-first operations dashboard around the verified Fleetx live-fleet and latest-trip APIs. The MVP will show all trucks, detailed truck telemetry, the latest Fleetx trip and its travelled path, the truck's separate current live location, safe live refreshes, and a current fleet snapshot export.

The MVP must not claim to know a planned destination, destination ETA, remaining distance, or historical trips that the available Fleetx APIs do not provide.

## Confirmed MVP scope

- Internal operations dashboard with one application login.
- Live fleet overview for roughly 338 trucks, refreshed every 60 seconds.
- Selected-truck detail refreshed every 30 seconds using `timeAfter` for incremental route points.
- Latest Fleetx trip summary and travelled route, with the current live location shown separately.
- Periodic local fleet history capture for RUNNING and IDLE trucks with valid GPS, stored as JSON array day files under `fleethistory/`. Snapshots include live `totalOdometer` when Fleetx reports it.
- Upload-based replay of captured fleet history day files using the existing route timeline, speed chart, and map components.
- Current trip odometer on truck detail: live `totalOdometer` minus latest-trip `sOdo`.
- On a loaded fleet-history day file, operators pick two IST timestamps and see kilometers traveled as the odometer difference between the nearest snapshots.
- No planned destination, remaining distance, destination ETA, route deviation, alerts, or multi-month trip history from Fleetx APIs.
- Authentication uses an 8-hour JWT session in an HttpOnly cookie, matched against one email and password configured in server-only environment variables.
- The MVP has no database. Fleetx telemetry and latest-trip routes are not persisted in the app, except for optional local append-only fleet history day files captured by a host scheduler script.
- Mapbox renders fleet markers, marker clustering, latest-trip start/end markers, the actual travelled polyline, and a separate current live-location marker.
- Export the currently displayed fleet snapshot as CSV.

## Product features

### Overview

- Fleet totals and status cards for running, idle, parked, disconnected, unreachable, removed, no-power, battery-discharged, and unknown states.
- Utilization, alarms, DTC, and fuel-sensor health summaries.
- Clusterable fleet map with status-aware markers.
- Last successful refresh, loading, stale-data, and API-error states.

### Fleet explorer

- Search by registration number, truck name, driver, and location.
- Filter by normalized status and telemetry freshness.
- Sort by registration, status, speed, odometer, mileage, and last update.
- Show registration, make/model, driver, status, speed, location, odometer, fuel consumption, mileage, and last telemetry time.
- Select a truck to open its detailed view.
- Export the currently displayed fleet snapshot as CSV.

### Truck detail

- Vehicle identity: registration, name, make, model, year, type, and fuel type.
- Driver name and operational identifiers that are safe to display.
- Current status, speed, coordinates/address, GPS freshness, odometer, reported fuel consumption, and reported mileage.
- Optional power, ignition, battery, and device attributes only when Fleetx supplies them.
- Latest-trip start and end points from `trip.sLat`/`trip.sLon` and `trip.eLat`/`trip.eLon`.
- Actual latest-trip route drawn from ordered Fleetx `routes`.
- Route-point timeline containing API-reported time, speed, status, and coordinates.
- Current live marker from `liveData`, displayed separately from the latest-trip endpoint.
- Empty-route and no-latest-trip states.
- Current trip odometer derived from live `totalOdometer` minus latest-trip `sOdo`.

### Fleet history replay

- Upload or paste one captured `.json` day file for a single vehicle.
- Client-side parsing only; uploaded files are not sent to the server and the dashboard does not browse local `fleethistory/` storage.
- Truck metadata header with registration, driver, last telemetry time, and snapshot count.
- Reuses the route timeline, speed chart, and travelled-path map for replayed snapshots.
- Timestamp range lookup (IST): select start and end times on the already loaded file; match the nearest snapshot to each time; show start/end odometer and kilometers traveled (`end − start`). Does not query S3 or live Fleetx for this calculation.

### Trip metrics

Display the following Fleetx summary fields without inventing missing semantics or units:

- Reported trip distance: `tOdo`
- Reported trip fuel: `tFuel`
- Reported mileage: `mileage`
- Reported duration: `duration`
- Start time: `sDate`
- Latest/end time: `eDate`
- Start odometer/fuel: `sOdo`, `sFuel`
- Latest/end odometer/fuel: `eOdo`, `eFuel`
- Current trip odometer (derived, labeled as such): live `totalOdometer` minus latest-trip `sOdo`. Show unavailable when either value is missing or the difference is negative.

Normalize timestamps only for safe display. Do not calculate average speed, GPS/route polyline distance, fuel usage, mileage, or trip completion state beyond the values Fleetx reports, except for the locked odometer-difference rules above. If a value is missing or invalid, show it as unavailable.

### Resilience and privacy

- Use coordinates when `address` is absent.
- Preserve unknown Fleetx statuses and map them to an `UNKNOWN` UI category.
- Distinguish stale data, no trip, inaccessible vehicle, authentication failure, timeout, and general network failure.
- Never expose Fleetx login credentials or bearer tokens to browser code.
- Hide IMEI, SIM, device IDs, and similarly sensitive fields from normal operational views.
- Redact secrets and sensitive response content from logs.

## Architecture and data flow

```mermaid
flowchart LR
  Browser[OperationsBrowser] -->|"Authenticated UI and polling"| NextApp[Next16App]
  NextApp --> Auth[SingleUserSession]
  Auth --> EnvCredentials[ServerEnvironmentCredentials]
  NextApp --> FleetRoutes[ProtectedRouteHandlers]
  FleetRoutes --> FleetClient[FleetxServerClient]
  FleetClient -->|"Login and bearer refresh"| Fleetx[FleetxAPI]
  FleetRoutes --> Normalizer[ValidationAndNormalization]
  Normalizer --> Browser
  Browser --> Mapbox[MapboxTilesAndMap]
```

### Fleetx server boundary

Implement the Fleetx integration in `src/lib/fleetx/` with:

- Server-only secret loading.
- Token acquisition and in-process caching.
- One reauthentication attempt after a Fleetx `401`.
- Request timeout and bounded retry behavior.
- Runtime response validation.
- Timestamp and numeric-field normalization.
- Optional-address handling.
- Consistent application errors and redacted logging.

### Application API

Add authenticated dynamic Route Handlers under `src/app/api/fleet/` for:

- Reduced live-fleet data.
- One selected truck's latest trip.
- Current fleet CSV export.

Route Handlers are dynamic and uncached by default in Next.js 16. Use an explicit short-lived server-side request deduplication layer so dashboard components share one Fleetx fleet request.

### Live update behavior

- The fleet overview polls once every 60 seconds.
- The selected truck polls once every 30 seconds.
- The first selected-truck request fetches the complete latest route using `vehicleId`.
- Later requests send the greatest normalized route `serverTime` as `timeAfter`.
- Merge, deduplicate, and sort incremental route points before rendering.
- If `tripId` changes, discard the previous client-side route and initialize the new latest trip.
- Do not poll every truck's latest-trip endpoint; only poll the truck currently being viewed.

## Planned application structure

- `src/app/page.tsx`: authenticated entry/redirect.
- `src/app/(auth)/login/page.tsx`: single-user login.
- `src/app/(dashboard)/layout.tsx`: protected dashboard shell.
- `src/app/(dashboard)/dashboard/page.tsx`: operational overview.
- `src/app/(dashboard)/fleet/page.tsx`: fleet explorer.
- `src/app/(dashboard)/fleet/[vehicleId]/page.tsx`: truck and latest-trip detail.
- `src/app/(dashboard)/fleet/history/page.tsx`: upload-based fleet history replay.
- `src/app/api/fleet/`: protected Fleetx-facing Route Handlers.
- `src/lib/auth/`: JWT creation, verification, cookie handling, credential matching, and protected-session helpers.
- `src/lib/fleetx/`: Fleetx client, schemas, normalization, errors, and token handling.
- `src/components/dashboard/`: KPI and overview components.
- `src/components/fleet/`: fleet table, filters, truck detail, trip metrics, and history replay.
- `src/components/maps/`: Mapbox fleet and route maps.
There is no public signup or password-reset flow. The application matches login input against `ADMIN_EMAIL` and `ADMIN_PASSWORD` on the server and never exposes those values to client code.

## Configuration

Validate required environment variables at startup:

- `FLEETX_BASE_URL`
- `FLEETX_BASIC_AUTH`
- `FLEETX_USERNAME`
- `FLEETX_PASSWORD`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `JWT_SECRET`
- URL-restricted Mapbox public token
- Optional `FLEET_HISTORY_ROOT` for the local append-only capture directory (defaults to `./fleethistory`)
- Optional `FLEET_HISTORY_CAPTURE_ENABLED` and `FLEET_HISTORY_INTERVAL_MINUTES` for automatic in-process capture while the server runs (defaults to enabled every 5 minutes)

Maintain a safe `.env.example` containing names and descriptions only. Never commit real credentials.

## Verification

### Unit tests

- Fleetx response schemas and optional fields.
- Fleet-wide numeric timestamps and single-vehicle string timestamps.
- API-reported metric validation, timestamp display, and unavailable-value fallbacks.
- Route merge, deduplication, ordering, and trip-change reset.
- Missing-address fallback.
- Unknown status handling.
- CSV escaping and field selection.

### Integration tests

- Fleetx login and token reuse.
- One-time reauthentication after `401`.
- Timeout and controlled error handling.
- Reduced live-fleet response.
- Latest-trip initial load and `timeAfter` updates.
- Empty route arrays and `404 no latest data exists`.

### End-to-end tests

- Login and protected-route behavior.
- Fleet refresh behavior.
- Search, filter, and sort.
- Truck selection and route rendering.
- API-reported trip metric cards and unavailable-value states.
- Current fleet CSV download.

Run lint, type checking, automated tests, and a production Next.js build before handoff.

## Delivery sequence

1. Set up dependencies, environment validation, JWT-based single-user authentication, dashboard shell, and design system.
2. Implement the server-only Fleetx client, schemas, normalization, token handling, and protected API routes.
3. Build the live overview, status KPIs, Mapbox fleet map, searchable fleet table, and current-snapshot CSV export.
4. Build selected-truck telemetry, latest-trip detail, travelled-route map, and separate current-location marker with incremental route polling.
5. Add error and empty states, automated tests, production checks, and setup/security documentation.

## Explicit limitations

- Destination ETA and remaining distance cannot be calculated because the current API does not provide a planned destination.
- `eLat` and `eLon` are the latest/end coordinates reported by Fleetx; they must not be presented as a planned destination.
- Older trips can disappear when Fleetx changes which trip is “latest.” The MVP does not promise Fleetx API historical trip retention, but optional local day-file capture can preserve periodic RUNNING and IDLE GPS snapshots for replay.
- Fuel and distance units are not formally verified in the available API information.
- The exact meanings of `trip.status` and `haltTrip` are unverified. Do not label trips active/completed solely from these fields.
- Official rate limits, token lifetime, SLA, and recommended polling intervals remain unknown.
