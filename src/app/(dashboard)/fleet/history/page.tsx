import { HistoryVisualizerClient } from "@/components/fleet/history-visualizer-client";

export default function FleetHistoryPage() {
  return (
    <section aria-label="Fleet history" className="min-w-0">
      <HistoryVisualizerClient />
    </section>
  );
}
