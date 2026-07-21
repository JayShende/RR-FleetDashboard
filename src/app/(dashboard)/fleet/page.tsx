import { FleetTable } from "@/components/fleet/fleet-table";

export default function FleetPage() {
  return (
    <section aria-labelledby="fleet-heading" className="min-w-0 space-y-4">
      <div>
        <h2 id="fleet-heading" className="text-xl font-semibold tracking-tight">
          Fleet
        </h2>
        <p className="text-sm text-muted-foreground">
          Find and inspect vehicles in the Rahul Roadways fleet.
        </p>
      </div>
      <FleetTable />
    </section>
  );
}
