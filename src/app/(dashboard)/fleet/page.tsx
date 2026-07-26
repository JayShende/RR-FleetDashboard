import type { Metadata } from "next";

import { FleetTable } from "@/components/fleet/fleet-table";
import { pageMetadata } from "@/lib/layout/site-metadata";

export const metadata: Metadata = pageMetadata.fleet;

export default function FleetPage() {
  return (
    <section aria-label="Fleet explorer" className="min-w-0">
      <FleetTable />
    </section>
  );
}
