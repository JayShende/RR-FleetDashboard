import type { Metadata } from "next";

import { HistoryRangeQueryClient } from "@/components/fleet/history-range-query-client";
import { pageMetadata } from "@/lib/layout/site-metadata";

export const metadata: Metadata = pageMetadata.fleetHistoryRangeQuery;

export default function FleetHistoryRangeQueryPage() {
  return (
    <section aria-label="Fleet history range query" className="min-w-0">
      <HistoryRangeQueryClient />
    </section>
  );
}