"use client";

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatTelemetryFreshness,
  TELEMETRY_FRESHNESS_VALUES,
} from "@/lib/fleet/telemetry-freshness";
import type {
  FleetFreshnessFilter,
  FleetStatusFilter,
  FleetTableFilters,
} from "@/lib/fleet/fleet-filters";
import { formatStatusCategory } from "@/lib/display/telemetry";
import { VEHICLE_STATUS_CATEGORIES } from "@/lib/fleetx/normalize/status";

interface FleetFiltersProps {
  filters: FleetTableFilters;
  onFiltersChange: (filters: FleetTableFilters) => void;
  resultCount: number;
  totalCount: number;
}

export function FleetFilters({
  filters,
  onFiltersChange,
  resultCount,
  totalCount,
}: FleetFiltersProps) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2 md:col-span-2 xl:col-span-2">
          <Label htmlFor="fleet-search">Search fleet</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="fleet-search"
              type="search"
              value={filters.search}
              placeholder="Registration, vehicle name, driver, or location"
              className="pl-8"
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  search: event.target.value,
                })
              }
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fleet-status-filter">Current status</Label>
          <Select
            value={filters.status}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                status: (value ?? "ALL") as FleetStatusFilter,
              })
            }
          >
            <SelectTrigger id="fleet-status-filter" className="w-full">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {VEHICLE_STATUS_CATEGORIES.map((status) => (
                <SelectItem key={status} value={status}>
                  {formatStatusCategory(status)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fleet-freshness-filter">Telemetry freshness</Label>
          <Select
            value={filters.freshness}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                freshness: (value ?? "ALL") as FleetFreshnessFilter,
              })
            }
          >
            <SelectTrigger id="fleet-freshness-filter" className="w-full">
              <SelectValue placeholder="All freshness" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All freshness</SelectItem>
              {TELEMETRY_FRESHNESS_VALUES.map((freshness) => (
                <SelectItem key={freshness} value={freshness}>
                  {formatTelemetryFreshness(freshness)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Showing {resultCount.toLocaleString("en-IN")} of{" "}
        {totalCount.toLocaleString("en-IN")} vehicles
      </p>
    </div>
  );
}
