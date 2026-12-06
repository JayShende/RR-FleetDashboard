# Rahul Roadways Fleet Operations Dashboard

Secure Next.js dashboard for Rahul Roadways fleet operations, built on verified Fleetx live-fleet and latest-trip APIs.

## Getting started

1. Copy `.env.example` to `.env.local` and fill in deployment-managed secrets.
2. Install dependencies:

```bash
pnpm install
```

3. Start the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the configured admin credentials.

## Scripts

- `pnpm dev` — start the Next.js development server
- `pnpm build` — production build
- `pnpm start` — run the production server
- `pnpm lint` — ESLint
- `pnpm test` — Vitest unit tests
- `pnpm capture:fleet-history` — capture one fleet history tick to local JSON day files

## Fleet history capture

The dashboard automatically captures RUNNING and IDLE truck snapshots while the Next.js server is running (`pnpm dev` or `pnpm start`). Each tick appends one JSON line per eligible truck to local day files:

```text
fleethistory/{year}/{MM}/{YYYY-MM-DD}/{vehicleNumber}.json
```

### Environment controls

| Variable | Default | Purpose |
|----------|---------|---------|
| `FLEET_HISTORY_CAPTURE_ENABLED` | `true` | Set to `false` to turn off automatic capture |
| `FLEET_HISTORY_INTERVAL_MINUTES` | `5` | Minutes between capture ticks |
| `FLEET_HISTORY_ROOT` | `./fleethistory` | Output directory for JSON day files |

When the server starts you should see:

```text
[fleet-history] scheduler started; interval=5 minute(s)
```

### Manual scripts

- `pnpm capture:fleet-history` — run one capture tick and exit
- `pnpm capture:fleet-history:watch` — run capture on the configured interval in a standalone process (optional alternative to the built-in scheduler)

Each eligible truck is stored as a JSON array in its day file:

```json
[
  {
    "capturedAt": "2026-07-22T08:08:13.062Z",
    "vehicleNumber": "MH04EY4947",
    "latitude": 19.3306116,
    "longitude": 73.0663383,
    "speed": 19,
    "statusCategory": "RUNNING"
  }
]
```

Captured files are gitignored.

## Fleet history replay

Open `/fleet/history` in the dashboard. The page has two tabs:

- **S3 files** — browse Lambda-generated day files from your S3 bucket by date (`year → month → day → vehicle`), then replay them on the map, view raw JSON, or download the file.
- **Upload** — upload or paste one captured `.json` day file for a single vehicle. Upload parsing stays in the browser.

### S3 browser environment

Configure these server-only variables to enable the S3 tab:

| Variable | Default | Purpose |
|----------|---------|---------|
| `AWS_ACCESS_KEY_ID` | — | IAM access key for read-only S3 browsing |
| `AWS_SECRET_ACCESS_KEY` | — | IAM secret for read-only S3 browsing |
| `FLEET_HISTORY_S3_BUCKET` | — | Bucket that stores captured history files |
| `AWS_REGION` | `ap-south-1` | AWS region for the bucket |
| `FLEET_HISTORY_S3_PREFIX` | `fleethistory` | Root prefix inside the bucket |

Expected object layout:

```text
s3://{bucket}/fleethistory/{year}/{MM}/{YYYY-MM-DD}/{vehicleNumber}.json
```

S3 access stays on the server through authenticated API routes; credentials are never exposed to browser code.

## Documentation

- Product scope: [`context/app_main.md`](context/app_main.md)
- Implementation modules: [`context/implementation_modules.md`](context/implementation_modules.md)
- Fleetx API notes: [`context/api/fleetx-api.md`](context/api/fleetx-api.md)

## Production deploy (EC2 + GitHub Actions)

Production builds use Next.js `output: "standalone"` so GitHub Actions can compile on a Linux runner and ship only `.next/standalone` to EC2 (no `pnpm build` on a small instance).

- `pnpm package:standalone` — copy `public` and `.next/static` into the standalone output after `pnpm build`
- `pnpm package:deploy` — create `fleet-dashboard-release.tar.gz` for upload
- Workflows: `.github/workflows/ci.yml` (lint, test, build) and `.github/workflows/deploy-ec2.yml` (build + SSH deploy)
- EC2 templates: `deploy/ec2/fleet-dashboard.service`, `deploy/ec2/environment.template`

## Verification

Before handoff, run:

```bash
pnpm lint
pnpm test
pnpm build
```
