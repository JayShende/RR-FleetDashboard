"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  formatReportedSpeed,
  formatTelemetryTimestamp,
} from "@/lib/display/telemetry";
import { FLEETX_FIELD_METADATA } from "@/lib/fleetx/field-metadata";
import type { RoutePointViewModel } from "@/lib/fleetx/view-models";
import {
  buildRouteSpeedChartData,
  formatRouteSpeedChartAxisTime,
  type RouteSpeedChartPoint,
} from "@/lib/trips/route-speed-chart";

const chartConfig = {
  speed: {
    label: FLEETX_FIELD_METADATA.speed.label,
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

interface RouteSpeedChartProps {
  routes: RoutePointViewModel[];
}

export function RouteSpeedChart({ routes }: RouteSpeedChartProps) {
  const chartData = useMemo(
    () => buildRouteSpeedChartData(routes),
    [routes],
  );

  if (chartData.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">Speed over route</h3>
        <p className="text-xs text-muted-foreground">
          {chartData.length.toLocaleString("en-IN")} plotted point
          {chartData.length === 1 ? "" : "s"}
        </p>
      </div>
      <ChartContainer
        config={chartConfig}
        className="aspect-auto h-[240px] w-full"
        aria-label="Speed over route chart"
      >
        <LineChart
          data={chartData}
          margin={{ left: 4, right: 12, top: 8, bottom: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="reportedAtMs"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={32}
            tickFormatter={(value) =>
              formatRouteSpeedChartAxisTime(Number(value))
            }
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            width={48}
            tickFormatter={(value) => Number(value).toLocaleString("en-IN")}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => {
                  const point = payload?.[0]?.payload as
                    | RouteSpeedChartPoint
                    | undefined;

                  if (!point) {
                    return "";
                  }

                  return formatTelemetryTimestamp(
                    new Date(point.reportedAtMs).toISOString(),
                  );
                }}
                formatter={(value) => formatReportedSpeed(Number(value))}
              />
            }
          />
          <Line
            dataKey="speed"
            type="monotone"
            stroke="var(--color-speed)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
