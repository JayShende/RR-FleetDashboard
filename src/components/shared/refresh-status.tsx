"use client";

import { LoaderCircle } from "lucide-react";

import { StaleDataBadge } from "@/components/shared/stale-data-badge";
import { Badge } from "@/components/ui/badge";
import { isStaleAfterFailedRefresh } from "@/lib/api/client-error";
import { formatRefreshTime } from "@/lib/display/metrics";

export interface RefreshStatusProps {
  isLoading?: boolean;
  isValidating?: boolean;
  hasData?: boolean;
  /** Present when the latest refresh failed while prior data is still shown. */
  error?: unknown;
  /** Timestamp in milliseconds for the most recent successful payload. */
  lastSuccessfulRefreshAt?: number | null;
  title?: string;
}

export function RefreshStatus({
  isLoading = false,
  isValidating = false,
  hasData = false,
  error = null,
  lastSuccessfulRefreshAt = null,
  title = "Refresh status",
}: RefreshStatusProps) {
  const lastRefreshLabel = formatRefreshTime(lastSuccessfulRefreshAt ?? undefined);
  const showingStaleData = isStaleAfterFailedRefresh(hasData, error);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">
          Last successful refresh:{" "}
          <time
            dateTime={
              lastSuccessfulRefreshAt
                ? new Date(lastSuccessfulRefreshAt).toISOString()
                : undefined
            }
          >
            {isLoading && !hasData ? "Loading…" : lastRefreshLabel}
          </time>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {showingStaleData ? <StaleDataBadge failedRefresh /> : null}
        {isValidating ? (
          <Badge variant="secondary" className="gap-1.5">
            <LoaderCircle aria-hidden="true" className="animate-spin" />
            Refreshing
          </Badge>
        ) : hasData && !showingStaleData ? (
          <Badge variant="outline">Up to date</Badge>
        ) : null}
      </div>
    </div>
  );
}
