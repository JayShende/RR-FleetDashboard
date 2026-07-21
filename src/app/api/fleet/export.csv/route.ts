import { NextResponse } from "next/server";

import { mapApplicationError, PRIVATE_NO_STORE_HEADERS } from "@/lib/api/responses";
import { requireSession } from "@/lib/auth/require-session";
import { getFleetSnapshot } from "@/lib/cache/fleet-snapshot";
import {
  buildFleetExportCsv,
  buildFleetExportFilename,
} from "@/lib/csv/fleet-export";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireSession();
    const snapshot = await getFleetSnapshot();
    const csv = buildFleetExportCsv(snapshot.vehicles);
    const filename = buildFleetExportFilename();

    return new NextResponse(csv, {
      status: 200,
      headers: {
        ...PRIVATE_NO_STORE_HEADERS,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return mapApplicationError(error);
  }
}
