# Fleetx API Knowledge Base

This document records the verified behavior of the Fleetx APIs used by the Rahul Roadways dashboard. It is intended as development context, not as an official Fleetx specification.

Last verified: **2026-07-21**

## Source

- Postman collection: `Rahul Roadways API Collection`
- Collection UID: `38039569-ee665657-362f-44a6-8f53-0e5f7cb9cdf5`
- Postman schema: Collection v2.1
- Base URL: `https://api.fleetx.io`
- Endpoints tested against the live Fleetx service:
  - `POST /api/v1/login`
  - `GET /api/v1/analytics/live`
  - `GET /api/v1/analytics/live/byNumber/{vehicleNumber}`
  - `GET /api/v1/trips/latest/`

## Security requirements

The source Postman collection contained a username, password, Basic Authorization credential, and bearer tokens directly in request definitions. Those values must not be copied into source code or documentation.

Before production use:

1. Rotate the exposed password, Basic credential, and bearer tokens.
2. Keep all credentials in server-side secret environment variables.
3. Never expose Fleetx credentials or access tokens to browser/client code.
4. Never log passwords, Basic credentials, access tokens, or the full login response.
5. Prefer obtaining a current bearer token from the login endpoint instead of keeping manually copied bearer tokens.

Suggested environment variable names:

```text
FLEETX_BASE_URL=https://api.fleetx.io
FLEETX_BASIC_AUTH=<secret>
FLEETX_USERNAME=<secret>
FLEETX_PASSWORD=<secret>
```

## Authentication flow

1. The application calls `POST /api/v1/login`.
2. Fleetx returns an `access_token`.
3. The application sends that token to analytics endpoints:

```http
Authorization: Bearer <access-token>
```

The observed login response did not include a clearly verified token-expiry field. Token lifetime and refresh behavior remain unknown. Code should handle `401` responses by obtaining a new token and retrying once.

---

## 1. LogIn API

### Purpose

Authenticates a Fleetx account using a password-grant flow. It returns an access token, account role, authorization scope, contact roles, and enabled Fleetx modules.

### Request

```http
POST https://api.fleetx.io/api/v1/login
Authorization: Basic <client-credential>
Content-Type: multipart/form-data
```

Form-data:

```ts
interface FleetxLoginRequest {
  username: string;
  password: string;
  grant_type: "password";
}
```

### Successful response

Observed status: `200 OK`

```ts
interface FleetxLoginResponse {
  access_token: string;
  token_type: string;
  scope: string;
  role: string;
  contact_roles: unknown[];
  modules: string[];
}
```

Observed behavior:

- Response content type: `application/json`
- Response size: approximately 6,848 bytes
- Response time during test: approximately 479 ms
- `role`: `ROLE_MANAGER`
- `contact_roles`: empty array
- `modules`: 54 strings
- `scope`: a long permission string

Treat `access_token`, `scope`, and the complete login response as sensitive.

### Development notes

- The Postman request uses `multipart/form-data`, not JSON.
- The Basic credential and account credentials are both required by the observed request.
- Capture only `access_token` for subsequent calls.
- Do not assume a token remains valid indefinitely.
- Retry authentication only once after an authorization failure to avoid loops.

---

## 2. Realtime Fleet API

### Purpose

Returns a fleet-wide live snapshot containing aggregate status counters and one telemetry record for every vehicle accessible to the bearer token.

### Request

```http
GET https://api.fleetx.io/api/v1/analytics/live
Authorization: Bearer <access-token>
```

- No request body.
- No required query parameters were present in the tested request.

### Successful response

Observed status: `200 OK`

```ts
interface FleetxRealtimeResponse {
  totalVehicles: number;
  runningVehicles: number;
  idleVehicles: number;
  parkedVehicles: number;
  removedVehicles: number;
  inshopVehicles: number;
  disconnectedVehicles: number;
  unreachableVehicles: number;
  immobilisedVehicles: number;
  nopowerVehicles: number;
  standbyVehicles: number;
  batteryDischargedVehicles: number;

  utilization: number;
  alarms: number;
  dtc: number;

  expiry: number;
  zeroExpiry: boolean;
  timezone: string;
  currency: string;
  fleetType: string;

  fuelSensorDisconnected: number;
  fuelSensorStuck: number;
  fuelSensorWorking: number;
  fuelSensorUncalibrated: number;

  vehicles: FleetxRealtimeVehicle[];
}
```

Vehicle item:

```ts
interface FleetxRealtimeVehicle {
  accountId: number;
  vehicleId: number;
  groupId: number;

  vehicleNumber: string;
  vehicleName: string;
  vehicleMake: string;
  vehicleModel: string;
  fuelType: string;
  vehicleYear: number;
  vehicleTypeValue: string;

  driverId: number;
  driverName: string;

  speed: number;
  status: string;
  currentStatus: string;

  latitude: number;
  longitude: number;
  address?: string;

  totalFuelConsumption: number;
  totalOdometer: number;
  mileage: number;
  currentKm: number;

  lastUpdatedAt: number;
  lastStatusTime: number;
  lastAccOn: number;
  durationEngineOn: number;

  deviceId: string;
  providerCode: string;
  eta: number;
  distance: number;

  otherAttributes: FleetxDeviceAttributes;
}
```

Observed device attributes:

```ts
interface FleetxDeviceAttributes {
  armStatus?: string;
  deviceType?: string;
  rssi?: string;
  motion?: string;
  odometer?: string;
  sat?: string;
  battery?: string;
  type?: string;
  vibration?: string;
  hdop?: string;
  ct?: string;
  powerStatus?: string;
  powerState?: string;
  actualStatus?: string;
  sim?: string;
  tripOdometer?: string;
  course?: string;
  imei?: string;
  serverTime?: string;
  firmware?: string;
  ignition?: string;
  status?: string;
  [key: string]: unknown;
}
```

`otherAttributes` is provider/device-specific. Fields may be missing or additional fields may appear. Most observed values were strings, including values that look numeric or boolean.

### Live test snapshot

The following is point-in-time test data and must not be treated as a permanent fleet total:

| Metric | Observed value |
| --- | ---: |
| Total vehicles | 338 |
| Running | 16 |
| Idle | 14 |
| Parked | 204 |
| Removed | 34 |
| In shop | 0 |
| Disconnected | 4 |
| Unreachable | 42 |
| Immobilised | 0 |
| No power | 0 |
| Standby | 0 |
| Battery discharged | 22 |
| Utilization | 4.0 |
| Alarms | 1 |
| DTC | 0 |

Additional observed response details:

- Response size: approximately 424,465 bytes
- Response time: approximately 233 ms
- Timezone: `Asia/Kolkata`
- Currency: `INR`
- `vehicles.length` matched `totalVehicles` at 338

### Development notes

- The response can be large. Fetch it server-side and avoid unnecessary repeated polling.
- Fleet counts change continuously.
- Do not assume every status string belongs to a closed enum unless the application defines an `UNKNOWN` fallback.
- Numeric timestamp units were observed but not formally confirmed by Fleetx documentation. Normalize and validate before display.
- `driverName`, location, address, device IDs, and vehicle identifiers are operationally sensitive.

---

## 3. Realtime By Vehicle API

### Purpose

Returns the latest telemetry for one vehicle identified by registration/license plate.

### Request

```http
GET https://api.fleetx.io/api/v1/analytics/live/byNumber/{vehicleNumber}
Authorization: Bearer <access-token>
```

```ts
interface FleetxByVehicleParams {
  vehicleNumber: string;
}
```

- No request body.
- No required query parameters were observed.
- URL-encode `vehicleNumber` before inserting it into the path.
- The bearer token must have access to the requested vehicle.

Example:

```http
GET /api/v1/analytics/live/byNumber/MH04LE8924
```

### Successful response

Observed status: `200 OK`

The API returns one vehicle object directly, not an array.

```ts
interface FleetxVehicleRealtimeResponse {
  accountId: number;
  vehicleId: number;
  groupId: number;

  vehicleNumber: string;
  vehicleName: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  vehicleTypeValue: string;
  fuelType: string;

  driverId: number;
  driverName: string;

  speed: number;
  status: string;
  currentStatus: string;

  latitude: number;
  longitude: number;
  address?: string;

  totalFuelConsumption: number;
  totalOdometer: number;
  mileage: number;

  lastUpdatedAt: string;
  lastStatusTime: string;
  lastAccOn: string;
  durationEngineOn: number;

  otherAttributes: Record<string, unknown>;
}
```

Observed type inconsistency:

- Fleet-wide endpoint timestamps were numbers.
- Single-vehicle endpoint timestamps were strings.

Do not share one unvalidated timestamp type between both endpoint responses. Normalize them at the API boundary.

### Vehicle-not-found response

Observed status: `404`

```ts
interface FleetxInvalidRequestResponse {
  error: "invalid_request";
  error_description: string;
}
```

The saved Postman request used `GJ39TA1664` with a bearer token that returned:

```text
Vehicle Not found with licensePlate GJ39TA1664
```

Likely explanations:

- The registration is stale or incorrect.
- The token cannot access that vehicle.
- The vehicle and token belong to different Fleetx accounts.

The endpoint itself was verified successfully using `MH04LE8924` with the matching account token:

- Status: `200 OK`
- Response size: approximately 710 bytes
- Response time: approximately 429 ms

### Development notes

- A `404 invalid_request` does not prove the endpoint is unavailable.
- Confirm the bearer token and vehicle belong to the same account.
- Treat vehicle numbers as user input: trim, validate, and URL-encode them.
- Distinguish `401` authentication failures from `404` vehicle-access/not-found failures.

---

## 4. Latest Trip API

### Purpose

Returns three related datasets for one vehicle:

1. `trip`: summary of the vehicle's latest trip, including start and end locations.
2. `routes`: ordered GPS/telemetry points after an optional cutoff timestamp.
3. `liveData`: the vehicle's current live location and status.

This endpoint does more than return one truck location. Use `liveData` for the current location and `routes` to draw or incrementally update the travelled path.

### Request

```http
GET https://api.fleetx.io/api/v1/trips/latest/
Authorization: Bearer <access-token>
```

Query parameters:

```ts
interface FleetxLatestTripParams {
  vehicleId: number;
  timeAfter?: number;
}
```

- `vehicleId` is required and must be an integer Fleetx vehicle ID.
- `timeAfter` is optional and is an epoch timestamp in milliseconds.
- When provided, `timeAfter` filters the `routes` array to points after the cutoff.
- `trip` and `liveData` are still returned when no route points exist after the cutoff.

Example:

```http
GET /api/v1/trips/latest/?vehicleId=2141764&timeAfter=1784625929001
```

The example cutoff represents `2026-07-21 14:55:29.001 IST`.

### Successful response

Observed status: `200 OK`

```ts
interface FleetxLatestTripResponse {
  trip: FleetxTripSummary;
  routes: FleetxRoutePoint[];
  liveData: FleetxRealtimeVehicle;
}
```

Trip summary:

```ts
interface FleetxTripSummary {
  deviceId: string;
  accountId: number;
  vehicleId: number;
  vehicleNumber: string;
  vehicleName: string;
  vehicleMake: string;
  vehicleModel: string;
  driverName: string;
  vehicleYear: number;
  groupId: number;
  driverId: number;
  fuelType: string;
  tripId: string;

  year: number;
  month: number;
  week: number;
  day: number;
  hour: number;

  sDate: string;
  sAddress: string;
  sLat: number;
  sLon: number;
  sOdo: number;
  sFuel: number;

  eDate: string;
  eAddress: string;
  eLat: number;
  eLon: number;
  eOdo: number;
  eFuel: number;

  tFuel: number;
  tOdo: number;
  status: boolean;
  mileage: number;
  alarm: number;
  dtc: number;
  duration: number;
  score: number;
  tOdometerWithFuel: number;
  durationCabinAcOn: number;
  durationConstructionMachineryOn: number;
  fuelConsumptionConstructionMachinery: number;
  tEVSOC: number;
  haltTrip: boolean;
}
```

Observed route point:

```ts
interface FleetxRoutePoint {
  deviceId: string;
  accountId: number;
  vehicleId: number;
  vehicleNumber: string;
  vehicleName: string;
  vehicleMake: string;
  vehicleModel: string;
  driverName: string;
  vehicleYear: number;
  groupId: number;
  driverId: number;
  fuelType: string;

  type: string;
  latitude: number;
  longitude: number;
  speed: number;
  timeStamp: string;
  createDate: string;
  serverTime: number;
  status: string;
  course: number;

  currentFuelConsumption: number;
  totalFuelConsumption: number;
  currentDEFConsumption: number;
  totalDEFConsumption: number;
  tripEVBatteryConsumed: number;
  tripEVBatteryVoltageConsumed: number;
  currentOdometer: number;
  totalOdometer: number;
  mileage: number;
  mileageDEF: number;
  mileageEV: number;
  mileageEVVoltage: number;

  rpm: string;
  lastAccOn: string;
  gear: number;
  rpmSlot: number;
  durationEngineOn: number;
  otherAttributes: FleetxDeviceAttributes;
}
```

`liveData` follows the same general shape as `FleetxRealtimeVehicle`, including current coordinates, optional address, current status, speed, odometer, driver/device details, and provider attributes.

### Verified response

Request:

```text
vehicleId=2141764
timeAfter=1784625929001
```

Observed vehicle:

- Vehicle number: `MH48CB0069`
- Vehicle make/model: TATA LPT 3518
- Vehicle type: Truck

Response:

- Status: `200 OK`
- Content type: `application/json`
- Response time: approximately 226 ms
- Response size: approximately 228,780 bytes
- Route points: 174
- First returned point: `2026-07-21 14:55:40`
- Last returned point: `2026-07-21 15:25:41`

The first route point occurred immediately after the `14:55:29.001` cutoff, confirming that `timeAfter` filters route points.

Observed latest-trip summary:

- Trip start: `2026-07-21 12:27:01`
- Trip end: `2026-07-21 15:25:41`
- Start location: Asalpha, Mumbai
- End location: Borivali West, Mumbai
- Trip distance (`tOdo`): approximately 22.73
- Trip status: `true`

Observed `liveData`:

- Current status: `PARKED`
- Speed: `0`
- Latitude: `19.218257649739584`
- Longitude: `72.8555908203125`
- Address: South V Road, Borivali West, Mumbai, Maharashtra, `400092`

Operational location and device identifiers are sensitive and should not be exposed unnecessarily.

### Parameter and error behavior

| Request | Status | Behavior |
| --- | ---: | --- |
| `vehicleId` + `timeAfter` | 200 | Returns filtered `routes`, plus `trip` and `liveData` |
| `vehicleId` only | 200 | Returns the full latest-trip route |
| Future `timeAfter` | 200 | Returns empty `routes`, but still returns `trip` and `liveData` |
| Missing `vehicleId` | 400 | `invalid_request`: required integer parameter is not present |
| Unknown `vehicleId` | 404 | `invalid_request`: `no latest data exists` |

Without `timeAfter`, the tested vehicle returned:

- 1,038 route points
- approximately 1,351,173 response bytes

This makes `timeAfter` important for incremental polling and bandwidth control.

### Development guidance

- Always send `vehicleId`.
- Use the Fleetx internal numeric vehicle ID, not the registration number.
- Use `timeAfter` for incremental route updates.
- Store the latest processed `serverTime` or equivalent timestamp and send it on the next poll.
- Deduplicate route points because cutoff inclusivity and timestamp collisions are not formally documented.
- Sort route points by a validated timestamp before drawing a path.
- Use `liveData.latitude` and `liveData.longitude` for the current map marker.
- Use `trip.sLat`/`trip.sLon` and `trip.eLat`/`trip.eLon` for trip endpoints.
- Treat `liveData.address`, `trip.sAddress`, and `trip.eAddress` as display metadata; coordinates remain the source of truth for map placement.
- Expect an empty `routes` array during periods with no new points.
- Do not request the entire latest trip repeatedly when only new points are needed.
- Validate route `type` values such as `GPS` and `ALARM` without assuming the observed values are exhaustive.

---

## Address behavior

### Relationship between coordinates and address

Fleetx generally returns an address produced by reverse-geocoding the vehicle's latitude and longitude.

Verified example for `MH04LE8924`:

```json
{
  "latitude": 19.21728515625,
  "longitude": 72.857080078125,
  "address": "Patrakar Sadan Road, Jai Jawan Nagar, Rajendra Nagar, Borivali, Mumbai, Maharashtra, India, 400066",
  "lastUpdatedAt": "2026-07-21 14:58:14"
}
```

Independent map data placed those coordinates in the same Borivali East/Rajendra Nagar area with PIN `400066`.

An address should still be considered approximate because of:

- GPS accuracy
- stale location fixes
- cached address enrichment
- differences between mapping providers
- road/locality naming differences
- postal-boundary differences

### Address completeness

Full fleet snapshot:

| Condition | Count |
| --- | ---: |
| Vehicle records checked | 338 |
| Address present | 310 |
| Address omitted | 28 |
| Missing-address rate | 8.3% |
| Valid non-zero coordinates | 338 |
| Valid coordinates but no address | 28 |

Missing addresses appeared across multiple statuses:

- `RUNNING`
- `IDLE`
- `UNREACHABLE`
- `REMOVED`
- `DISABLED`

The omission is not limited to one vehicle status.

### Single-vehicle address test

A stratified sample of 30 vehicle numbers was tested:

- 30/30 calls returned `200 OK`.
- 15/15 vehicles with an address in the fleet response returned the address individually.
- 15/15 vehicles without a fleet address also omitted it individually.
- The missing value was not `null`.
- The missing value was not an empty string.
- The `address` key was absent from the JSON object.

Example vehicles where `address` was omitted despite valid coordinates:

| Vehicle | Status | Coordinates | Address key |
| --- | --- | --- | --- |
| `MH04CA2864` | `UNREACHABLE` | Valid | Omitted |
| `MH04DK6167` | `IDLE` | Valid | Omitted |
| `DL7CS3737` | `RUNNING` | Valid | Omitted |
| `MH04FJ5267` | `REMOVED` | Valid | Omitted |
| `MH48J0756` | `DISABLED` | Valid | Omitted |

Independent reverse-geocoding found valid addresses for 5/5 tested missing-address coordinate pairs. This indicates an address enrichment/caching omission in Fleetx rather than invalid latitude/longitude values.

### Address accuracy sample

Six address/coordinate pairs were compared with OpenStreetMap Nominatim:

| Vehicle | Fleetx result | Independent result | Assessment |
| --- | --- | --- | --- |
| `MH04LE8924` | Borivali, `400066` | Borivali East, `400066` | Consistent |
| `MH46AF9342` | Ahmednagar, `413201` | Jamkhed/Ahilyanagar, `413201` | Consistent |
| `MH04GR6896` | Bhiwandi, `421302` | Bhiwandi, `421302` | Strong match |
| `MH04FD3444` | Kandali Tarf Rahur, `421601` | Kaneri/Bhiwandi, `421302` | Material mismatch |
| `MH04FD5209` | Rajani Road, Vasai, `401201` | Rajni Road, Vasai, `401200` | Same locality; PIN differs |
| `MH04LE5163_SIMBASE_TRACKING` | FM Cariappa Flyover, `400092` | FM Cariappa Flyover, `400066` | Same road; PIN differs |

Summary:

- 5/6 matched the same road or general locality.
- 3/6 had the exact same PIN code.
- `MH04FD3444` requires review because both locality and PIN differed materially.

### Required client behavior

Always model the field as optional:

```ts
interface FleetxLocation {
  latitude: number;
  longitude: number;
  address?: string;
}
```

Recommended display logic:

```ts
function getLocationLabel(location: FleetxLocation): string {
  const address = location.address?.trim();

  if (address) {
    return address;
  }

  return `${location.latitude}, ${location.longitude}`;
}
```

For a richer fallback:

1. Use the Fleetx address when present.
2. Otherwise place the vehicle on the map using coordinates.
3. Optionally reverse-geocode coordinates through an approved provider.
4. Cache fallback geocoding results.
5. Respect the provider's rate limits and privacy terms.
6. Do not treat missing `address` as an API failure when status is `200` and coordinates are valid.

---

## Suggested service boundary

Keep Fleetx integration behind a server-side module:

```ts
interface FleetxClient {
  login(): Promise<string>;
  getRealtimeFleet(): Promise<FleetxRealtimeResponse>;
  getRealtimeVehicle(
    vehicleNumber: string,
  ): Promise<FleetxVehicleRealtimeResponse>;
  getLatestTrip(
    vehicleId: number,
    timeAfter?: number,
  ): Promise<FleetxLatestTripResponse>;
}
```

Recommended responsibilities:

- Secret loading
- Token acquisition and caching
- One-time reauthentication after `401`
- Request timeout and cancellation
- Response validation
- Timestamp normalization
- Optional-address handling
- Consistent application-level errors
- Redacted logging

Do not return Fleetx access tokens to the frontend.

## Error-handling guidance

| Situation | Recommended behavior |
| --- | --- |
| Login returns `401`/`403` | Report authentication/configuration failure; do not repeatedly retry |
| Analytics returns `401` | Refresh login token and retry once |
| By-vehicle returns `404 invalid_request` | Show vehicle unavailable/not accessible; verify token-account relationship |
| Latest-trip request omits `vehicleId` | Treat as a client validation error; do not send the request |
| Latest-trip returns `404 no latest data exists` | Show no trip data for the requested vehicle |
| Latest-trip returns empty `routes` | Keep `trip` and `liveData`; wait for new telemetry |
| Request timeout/network error | Retry with bounded exponential backoff |
| `address` omitted | Continue with coordinates; optionally reverse-geocode |
| Unknown response shape | Fail validation and log a redacted schema diagnostic |
| Unknown vehicle status | Preserve value and map to an `UNKNOWN` UI category |

## Validation recommendations

Runtime validation should reflect observed optional and inconsistent fields:

- `address` is optional.
- `otherAttributes` is open-ended.
- Single-vehicle timestamps are strings.
- Fleet-wide timestamps are numbers in the observed response.
- Arrays may be empty.
- New fields may be added by Fleetx.

Avoid strict parsing that rejects harmless additional fields.

## Performance recommendations

- The fleet response was approximately 424 KB for 338 vehicles.
- The unfiltered latest-trip response was approximately 1.35 MB for 1,038 route points.
- Fetch on the server and return only fields required by each UI.
- Avoid requesting the fleet endpoint separately from many components.
- Deduplicate and cache requests for an appropriate short interval.
- Use the by-vehicle endpoint for focused refreshes.
- Use `timeAfter` for incremental latest-trip route polling.
- Do not reverse-geocode every vehicle on every poll.

## Known unknowns

The following were not established by the Postman collection or tests:

- Official Fleetx rate limits
- Access-token lifetime
- Refresh-token support
- Complete error-code catalog
- Formal units for every numeric field
- Formal timestamp timezone/unit guarantees
- Whether all device providers return the same `otherAttributes`
- SLA, uptime, and recommended polling interval
- Whether address enrichment occurs synchronously or asynchronously

Do not invent behavior for these items. Confirm them with Fleetx documentation or support before depending on them.

## Test checklist

- [ ] Login succeeds with secrets loaded from the environment.
- [ ] Token is not exposed in logs or client responses.
- [ ] Fleet response passes runtime validation.
- [ ] `vehicles.length` and aggregate totals are handled independently.
- [ ] Unknown vehicle statuses do not break the UI.
- [ ] Missing `address` renders coordinates or a fallback label.
- [ ] Address mismatch does not move the map marker away from coordinates.
- [ ] By-vehicle lookup succeeds for an accessible vehicle.
- [ ] Invalid/inaccessible vehicle returns a controlled not-found state.
- [ ] Latest-trip lookup validates `vehicleId` before sending.
- [ ] Latest-trip polling uses `timeAfter` after the initial load.
- [ ] Empty latest-trip routes preserve trip summary and live data.
- [ ] Route points are deduplicated and ordered before map rendering.
- [ ] Expired token triggers at most one reauthentication attempt.
- [ ] Timeout and network failures produce a recoverable error.
- [ ] Timestamp variants normalize to the application's date representation.

