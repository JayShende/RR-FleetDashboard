import { requireSession } from "@/lib/auth/require-session";
import { apiSuccess, mapApplicationError } from "@/lib/api/responses";
import { getFleetSnapshot } from "@/lib/cache/fleet-snapshot";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireSession();
    const snapshot = await getFleetSnapshot();

    return apiSuccess(snapshot);
  } catch (error) {
    return mapApplicationError(error);
  }
}
