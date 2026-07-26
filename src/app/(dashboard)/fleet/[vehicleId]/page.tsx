import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TruckDetailClient } from "@/components/fleet/truck-detail-client";
import { parseRouteVehicleId } from "@/lib/fleet/selection";
import { createPageMetadata } from "@/lib/layout/site-metadata";

type TruckDetailPageProps = {
  params: Promise<{ vehicleId: string }>;
};

export async function generateMetadata({
  params,
}: TruckDetailPageProps): Promise<Metadata> {
  const { vehicleId } = await params;

  return createPageMetadata(
    `Truck ${vehicleId}`,
    "Latest trip, live location, route timeline, and truck telemetry.",
  );
}

export default async function TruckDetailPage({ params }: TruckDetailPageProps) {
  const { vehicleId } = await params;
  const parsedVehicleId = parseRouteVehicleId(vehicleId);

  if (!parsedVehicleId) {
    notFound();
  }

  return <TruckDetailClient vehicleId={parsedVehicleId} />;
}
