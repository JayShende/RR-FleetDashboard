import { formatStatusCategory } from "@/lib/display/telemetry";
import type { VehicleStatusCategory } from "@/lib/fleetx/normalize/status";
import { getStatusMarkerColor } from "@/lib/maps/status-colors";

const LEGEND_STATUSES: VehicleStatusCategory[] = [
  "RUNNING",
  "IDLE",
  "PARKED",
  "DISCONNECTED",
  "UNREACHABLE",
  "UNKNOWN",
];

/**
 * Text + color legend so map marker hues are never the only status cue.
 */
export function FleetStatusLegend() {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"
      role="list"
      aria-label="Vehicle status legend"
    >
      {LEGEND_STATUSES.map((status) => (
        <span
          key={status}
          role="listitem"
          className="inline-flex items-center gap-1.5 text-foreground"
        >
          <span
            aria-hidden="true"
            className="inline-block size-2.5 rounded-full"
            style={{ backgroundColor: getStatusMarkerColor(status) }}
          />
          {formatStatusCategory(status)}
        </span>
      ))}
      <span role="listitem" className="text-muted-foreground">
        Marker color matches status; labels appear in popups and the fleet table.
      </span>
    </div>
  );
}
