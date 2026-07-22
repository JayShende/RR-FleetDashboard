import { Badge } from "@/components/ui/badge";
import { formatStatusCategory } from "@/lib/display/telemetry";
import type { VehicleStatusCategory } from "@/lib/fleetx/normalize/status";
import { getStatusMarkerColor } from "@/lib/maps/status-colors";
import { cn } from "@/lib/utils";

export interface StatusBadgeProps {
  statusCategory: VehicleStatusCategory;
  className?: string;
}

/**
 * Status chip with a colored indicator and readable text.
 * Color alone never conveys status — the label is always present.
 */
export function StatusBadge({ statusCategory, className }: StatusBadgeProps) {
  const markerColor = getStatusMarkerColor(statusCategory);

  return (
    <Badge
      variant="outline"
      className={cn("w-fit gap-1.5 text-foreground", className)}
      style={{ borderColor: markerColor }}
    >
      <span
        aria-hidden="true"
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: markerColor }}
      />
      {formatStatusCategory(statusCategory)}
    </Badge>
  );
}
