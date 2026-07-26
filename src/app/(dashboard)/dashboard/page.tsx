import type { Metadata } from "next";

import { OverviewClient } from "@/components/dashboard/overview-client";
import { pageMetadata } from "@/lib/layout/site-metadata";

export const metadata: Metadata = pageMetadata.overview;

export default function DashboardPage() {
  return (
    <section aria-label="Fleet overview" className="min-w-0">
      <OverviewClient />
    </section>
  );
}
