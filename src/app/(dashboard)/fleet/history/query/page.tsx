import type { Metadata } from "next";
import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";

import { HistoryRangeQueryClient } from "@/components/fleet/history-range-query-client";
import { pageMetadata } from "@/lib/layout/site-metadata";

export const metadata: Metadata = pageMetadata.fleetHistoryRangeQuery;

function HistoryRangeQueryFallback() {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      Loading query form...
    </div>
  );
}

export default function FleetHistoryRangeQueryPage() {
  return (
    <section aria-label="Fleet history range query" className="min-w-0">
      <Suspense fallback={<HistoryRangeQueryFallback />}>
        <HistoryRangeQueryClient />
      </Suspense>
    </section>
  );
}