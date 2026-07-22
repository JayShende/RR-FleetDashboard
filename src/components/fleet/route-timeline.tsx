"use client";

import { memo, useCallback, useMemo, useRef, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatReportedSpeed,
  formatStatusCategory,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { UNAVAILABLE_METRIC_LABEL } from "@/lib/display/metrics";
import { formatCoordinatePair } from "@/lib/fleet/display";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { RoutePointViewModel } from "@/lib/fleetx/view-models";
import { getStatusMarkerColor } from "@/lib/maps/status-colors";
import { getRoutePointReportedTime } from "@/lib/trips/route-timeline-display";
import { getRoutePointKey } from "@/lib/trips/route-point-key";
import {
  computeVirtualWindow,
  ROUTE_TIMELINE_OVERSCAN,
  ROUTE_TIMELINE_ROW_HEIGHT_PX,
  ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX,
} from "@/lib/trips/route-timeline-window";

interface RouteTimelineProps {
  routes: RoutePointViewModel[];
}

interface RouteTimelineRowProps {
  index: number;
  point: RoutePointViewModel;
}

const RouteTimelineRow = memo(function RouteTimelineRow({
  index,
  point,
}: RouteTimelineRowProps) {
  const reportedTime = getRoutePointReportedTime(point);

  return (
    <tr
      aria-rowindex={index + 1}
      className="border-b transition-colors hover:bg-muted/50"
      style={{ height: ROUTE_TIMELINE_ROW_HEIGHT_PX }}
    >
      <td className="w-16 px-3 py-2 align-middle font-medium tabular-nums">
        {index + 1}
      </td>
      <td className="w-44 px-3 py-2 align-middle">
        {formatTelemetryTimestamp(reportedTime)}
      </td>
      <td className="w-24 px-3 py-2 align-middle tabular-nums">
        {formatReportedSpeed(point.speed)}
      </td>
      <td className="px-3 py-2 align-middle">
        <div className="flex min-w-0 flex-col gap-1">
          <Badge
            variant="outline"
            className="w-fit gap-1.5"
            style={{
              borderColor: getStatusMarkerColor(point.statusCategory),
              color: getStatusMarkerColor(point.statusCategory),
            }}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{
                backgroundColor: getStatusMarkerColor(point.statusCategory),
              }}
            />
            {formatStatusCategory(point.statusCategory)}
          </Badge>
          <span className="truncate text-xs text-muted-foreground">
            {point.rawStatus.trim() || UNAVAILABLE_METRIC_LABEL}
          </span>
        </div>
      </td>
      <td className="w-48 px-3 py-2 align-middle tabular-nums">
        {formatCoordinatePair(point.location.latitude, point.location.longitude)}
      </td>
    </tr>
  );
});

export function RouteTimeline({ routes }: RouteTimelineProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback(() => {
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    setScrollTop(viewport.scrollTop);
  }, []);

  const virtualWindow = useMemo(
    () =>
      computeVirtualWindow({
        scrollTop,
        viewportHeight: ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX,
        itemCount: routes.length,
        rowHeight: ROUTE_TIMELINE_ROW_HEIGHT_PX,
        overscan: ROUTE_TIMELINE_OVERSCAN,
      }),
    [routes.length, scrollTop],
  );

  const visibleRoutes = useMemo(() => {
    if (virtualWindow.endIndex < virtualWindow.startIndex) {
      return [];
    }

    return routes.slice(
      virtualWindow.startIndex,
      virtualWindow.endIndex + 1,
    );
  }, [routes, virtualWindow.endIndex, virtualWindow.startIndex]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Route timeline</CardTitle>
        <CardDescription>
          Ordered Fleetx route points with reported time, speed, status, and
          coordinates. Status values are shown as reported without inferring trip
          completion.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {routes.length.toLocaleString("en-IN")} route point
          {routes.length === 1 ? "" : "s"}
        </p>

        {routes.length === 0 ? (
          <EmptyState
            title="No route points yet"
            description="No route points are available for this latest trip yet. Trip summary and live location are preserved when present."
          />
        ) : (
          <div className="overflow-hidden rounded-md border">
            <table className="w-full min-w-[44rem] table-fixed caption-bottom text-sm">
              <thead className="border-b bg-background [&_tr]:border-b">
                <tr>
                  <th className="h-10 w-16 px-3 text-left align-middle font-medium whitespace-nowrap">
                    Point
                  </th>
                  <th className="h-10 w-44 px-3 text-left align-middle font-medium whitespace-nowrap">
                    {FLEETX_FIELD_METADATA.routeTimeStamp.label}
                  </th>
                  <th className="h-10 w-24 px-3 text-left align-middle font-medium whitespace-nowrap">
                    {FLEETX_FIELD_METADATA.speed.label}
                  </th>
                  <th className="h-10 px-3 text-left align-middle font-medium whitespace-nowrap">
                    {FLEETX_FIELD_METADATA.status.label}
                  </th>
                  <th className="h-10 w-48 px-3 text-left align-middle font-medium whitespace-nowrap">
                    Coordinates
                  </th>
                </tr>
              </thead>
            </table>
            <div
              ref={viewportRef}
              className="overflow-auto"
              style={{ height: ROUTE_TIMELINE_VIEWPORT_HEIGHT_PX }}
              onScroll={handleScroll}
              role="region"
              aria-label="Latest trip route timeline"
            >
              <div
                style={{
                  height: virtualWindow.totalHeight,
                  position: "relative",
                }}
              >
                <table
                  className="absolute w-full min-w-[44rem] table-fixed caption-bottom text-sm"
                  style={{ top: virtualWindow.offsetY }}
                >
                  <tbody>
                    {visibleRoutes.map((point, visibleIndex) => {
                      const index = virtualWindow.startIndex + visibleIndex;

                      return (
                        <RouteTimelineRow
                          key={getRoutePointKey(point)}
                          index={index}
                          point={point}
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
