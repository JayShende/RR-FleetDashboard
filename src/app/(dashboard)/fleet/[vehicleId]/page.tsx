import { notFound } from "next/navigation";

import { TruckDetailClient } from "@/components/fleet/truck-detail-client";
import { parseRouteVehicleId } from "@/lib/fleet/selection";

type TruckDetailPageProps = {
  params: Promise<{ vehicleId: string }>;
};

export default async function TruckDetailPage({ params }: TruckDetailPageProps) {
  const { vehicleId } = await params;
  const parsedVehicleId = parseRouteVehicleId(vehicleId);

  if (!parsedVehicleId) {
    notFound();
  }

  return <TruckDetailClient vehicleId={parsedVehicleId} />;
}
