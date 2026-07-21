"use client";

import useSWR from "swr";

import { FLEET_LIVE_KEY, fetchFleetLive } from "@/lib/api/fleet-live";

/** Shared live-fleet resource for overview cards, map, and table. */
export function useFleetSnapshot() {
  return useSWR(FLEET_LIVE_KEY, fetchFleetLive, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });
}

export { FLEET_LIVE_KEY, fetchFleetLive } from "@/lib/api/fleet-live";
