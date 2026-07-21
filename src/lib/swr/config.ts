import type { SWRConfiguration } from "swr";

/** Fleet overview polling interval aligned with operations requirements. */
export const FLEET_REFRESH_INTERVAL_MS = 60_000;

/** Selected-truck latest-trip polling interval. */
export const LATEST_TRIP_REFRESH_INTERVAL_MS = 30_000;

/** Shared SWR defaults for dashboard polling resources. */
export const swrProviderConfig: SWRConfiguration = {
  revalidateOnFocus: true,
  refreshWhenHidden: false,
  keepPreviousData: true,
  shouldRetryOnError: false,
};

/** Fleet snapshot hook overrides layered on top of the shared provider. */
export const fleetSnapshotSwrConfig: SWRConfiguration = {
  ...swrProviderConfig,
  refreshInterval: FLEET_REFRESH_INTERVAL_MS,
};
