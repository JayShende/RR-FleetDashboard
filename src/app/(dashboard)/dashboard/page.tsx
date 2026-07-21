import { OverviewClient } from "@/components/dashboard/overview-client";

export default function DashboardPage() {
  return (
    <section aria-labelledby="overview-heading" className="min-w-0 space-y-4">
      <div>
        <h2 id="overview-heading" className="text-xl font-semibold tracking-tight">
          Fleet overview
        </h2>
        <p className="text-sm text-muted-foreground">
          Monitor Rahul Roadways fleet activity and operational health.
        </p>
      </div>
      <OverviewClient />
    </section>
  );
}
