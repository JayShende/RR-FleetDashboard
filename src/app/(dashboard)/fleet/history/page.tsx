import type { Metadata } from "next";

import { HistoryVisualizerClient } from "@/components/fleet/history-visualizer-client";
import { pageMetadata } from "@/lib/layout/site-metadata";

export const metadata: Metadata = pageMetadata.fleetHistory;

export default function FleetHistoryPage() {
  return (
    <section aria-label="Fleet history" className="min-w-0">
      <HistoryVisualizerClient />
    </section>
  );
}
