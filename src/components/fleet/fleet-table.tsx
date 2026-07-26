"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Columns3 } from "lucide-react";

import {
  DEFAULT_FLEET_COLUMN_VISIBILITY,
  DEFAULT_FLEET_TABLE_PAGE_SIZE,
  FLEET_COLUMN_LABELS,
  fleetColumns,
  FLEET_TABLE_PAGE_SIZES,
} from "@/components/fleet/fleet-columns";
import { FleetExportButton } from "@/components/fleet/export-button";
import { FleetFilters } from "@/components/fleet/fleet-filters";
import { ApiError } from "@/components/shared/api-error";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getTruckDetailHref } from "@/lib/fleet/display";
import {
  DEFAULT_FLEET_TABLE_FILTERS,
  filterFleetVehicles,
  type FleetTableFilters,
} from "@/lib/fleet/fleet-filters";
import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";
import { useFleetSnapshot } from "@/lib/swr/use-fleet-snapshot";

const EMPTY_VEHICLES: FleetVehicleViewModel[] = [];

function FleetTableSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function FleetTable() {
  const router = useRouter();
  const [hasMounted, setHasMounted] = useState(false);
  const [filters, setFilters] = useState<FleetTableFilters>(
    DEFAULT_FLEET_TABLE_FILTERS,
  );
  const [sorting, setSorting] = useState<SortingState>([
    { id: "vehicleNumber", desc: false },
  ]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    DEFAULT_FLEET_COLUMN_VISIBILITY,
  );
  const { data, error, isLoading, mutate } = useFleetSnapshot();

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const vehicles = data?.vehicles ?? EMPTY_VEHICLES;
  const filteredVehicles = useMemo(
    () => filterFleetVehicles(vehicles, filters),
    [vehicles, filters],
  );

  const table = useReactTable({
    data: filteredVehicles,
    columns: fleetColumns,
    state: {
      sorting,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: DEFAULT_FLEET_TABLE_PAGE_SIZE,
      },
    },
  });

  const showInitialLoading = !hasMounted || (isLoading && !data);
  const pageCount = table.getPageCount();
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Search, filter, and inspect live telemetry for all trucks.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="outline" size="sm" />}
            >
              <Columns3 aria-hidden="true" />
              Columns
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) =>
                        column.toggleVisibility(checked === true)
                      }
                    >
                      {FLEET_COLUMN_LABELS[column.id] ?? column.id}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <FleetExportButton />
        </div>
      </div>

      <FleetFilters
        filters={filters}
        onFiltersChange={(nextFilters) => {
          setFilters(nextFilters);
          table.setPageIndex(0);
        }}
        resultCount={filteredVehicles.length}
        totalCount={vehicles.length}
      />

      {hasMounted && error ? (
        <ApiError
          error={error}
          title="Fleet data unavailable"
          fallbackDescription="The fleet explorer could not be loaded."
          onRetry={() => {
            void mutate();
          }}
        />
      ) : null}

      {showInitialLoading ? (
        <FleetTableSkeleton />
      ) : (
        <>
          <div className="min-w-0 overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="hover:bg-transparent">
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="sticky top-0 z-10 bg-card"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length > 0 ? (
                  table.getRowModel().rows.map((row) => {
                    const vehicle = row.original;
                    const detailHref = getTruckDetailHref(vehicle.vehicleId);

                    return (
                      <TableRow
                        key={row.id}
                        tabIndex={0}
                        role="link"
                        aria-label={`View details for ${vehicle.vehicleNumber}`}
                        className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                        onClick={() => router.push(detailHref)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            router.push(detailHref);
                          }
                        }}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={fleetColumns.length} className="p-0">
                      <EmptyState
                        className="rounded-none border-0 py-8"
                        title="No matching vehicles"
                        description={
                          vehicles.length === 0
                            ? "No trucks are present in the current fleet snapshot."
                            : "No vehicles match the current filters."
                        }
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Label htmlFor="fleet-page-size">Rows per page</Label>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  if (value) {
                    table.setPageSize(Number(value));
                  }
                }}
              >
                <SelectTrigger id="fleet-page-size" size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FLEET_TABLE_PAGE_SIZES.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-muted-foreground">
                Page {pageCount === 0 ? 0 : pageIndex + 1} of {pageCount}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
