"use client";

import { LoaderCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatRefreshTime } from "@/lib/display/metrics";

export interface RefreshStatusProps {
  isLoading?: boolean;
  isValidating?: boolean;
  hasData?: boolean;
  /** Timestamp in milliseconds for the most recent successful payload. */
  lastSuccessfulRefreshAt?: number | null;
  title?: string;
}

export function RefreshStatus({
  isLoading = false,
  isValidating = false,
  hasData = false,
  lastSuccessfulRefreshAt = null,
  title = "Refresh status",
}: RefreshStatusProps) {
  const lastRefreshLabel = formatRefreshTime(lastSuccessfulRefreshAt ?? undefined);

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
        {isValidating ? (
          <Badge variant="secondary" className="gap-1.5">
            <LoaderCircle aria-hidden="true" className="animate-spin" />
            Refreshing
          </Badge>
        ) : hasData ? (
          <Badge variant="outline">Up to date</Badge>
        ) : null}
      </div>
    </div>
  );
}
