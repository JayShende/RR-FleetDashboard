import { ClockAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  classifyTelemetryFreshness,
  formatTelemetryFreshness,
  type TelemetryFreshness,
} from "@/lib/fleet/telemetry-freshness";
import { cn } from "@/lib/utils";

export interface StaleDataBadgeProps {
  /** ISO timestamp of the last telemetry update, when known. */
  lastUpdatedAt?: string | null;
  /** Explicit freshness override (e.g. failed refresh with kept data). */
  freshness?: TelemetryFreshness;
  /** Wall-clock used for classification; defaults to Date.now(). */
  nowMs?: number;
  className?: string;
  /** Label when showing failed-refresh stale state rather than telemetry age. */
  failedRefresh?: boolean;
}

/**
 * Visible stale / unavailable telemetry indicator (not color-only).
 */
export function StaleDataBadge({
  lastUpdatedAt,
  freshness: freshnessOverride,
  nowMs,
  className,
  failedRefresh = false,
}: StaleDataBadgeProps) {
  const freshness =
    freshnessOverride ??
    classifyTelemetryFreshness(lastUpdatedAt, nowMs);

  if (failedRefresh) {
    return (
      <Badge
        variant="outline"
        className={cn("gap-1.5 border-amber-600/40 text-amber-800 dark:text-amber-200", className)}
      >
        <ClockAlert aria-hidden="true" className="size-3.5" />
        Showing last successful data
      </Badge>
    );
  }

  if (freshness === "FRESH") {
    return null;
  }

  const label =
    freshness === "STALE"
      ? "Stale telemetry"
      : formatTelemetryFreshness(freshness);

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5",
        freshness === "STALE" &&
          "border-amber-600/40 text-amber-800 dark:text-amber-200",
        freshness === "UNAVAILABLE" && "text-muted-foreground",
        className,
      )}
    >
      <ClockAlert aria-hidden="true" className="size-3.5" />
      {label}
    </Badge>
  );
}
