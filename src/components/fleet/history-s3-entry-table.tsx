"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, LoaderCircle, Search } from "lucide-react";

import {
  DEFAULT_S3_ENTRY_TABLE_PAGE_SIZE,
  historyS3Columns,
  S3_ENTRY_TABLE_PAGE_SIZES,
} from "@/components/fleet/history-s3-columns";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { FleetHistoryS3BrowseEntry } from "@/lib/fleet-history/s3-storage";
import { cn } from "@/lib/utils";

interface HistoryS3EntryTableProps {
  entries: FleetHistoryS3BrowseEntry[];
  selectedKey: string | null;
  isFileLoading: boolean;
  loadingKey: string | null;
  onOpenFolder: (entry: FleetHistoryS3BrowseEntry) => void;
  onOpenFile: (entry: FleetHistoryS3BrowseEntry) => void;
}

function filterS3EntriesBySearch(
  entries: FleetHistoryS3BrowseEntry[],
  searchQuery: string,
): FleetHistoryS3BrowseEntry[] {
  const query = searchQuery.trim().toLowerCase();

  if (!query) {
    return entries;
  }

  return entries.filter((entry) => entry.name.toLowerCase().includes(query));
}

export function HistoryS3EntryTable({
  entries,
  selectedKey,
  isFileLoading,
  loadingKey,
  onOpenFolder,
  onOpenFile,
}: HistoryS3EntryTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: false },
  ]);

  const filteredEntries = useMemo(
    () => filterS3EntriesBySearch(entries, searchQuery),
    [entries, searchQuery],
  );

  const table = useReactTable({
    data: filteredEntries,
    columns: historyS3Columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: DEFAULT_S3_ENTRY_TABLE_PAGE_SIZE,
      },
    },
  });

  const pageCount = table.getPageCount();
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const visibleRows = table.getRowModel().rows;
  const hasSearchQuery = searchQuery.trim().length > 0;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="s3-entry-search">Search files</Label>
        <div className="relative max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="s3-entry-search"
            type="search"
            value={searchQuery}
            placeholder="Vehicle number or file name"
            className="pl-8"
            onChange={(event) => {
              setSearchQuery(event.target.value);
              table.setPageIndex(0);
            }}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {hasSearchQuery
            ? `${filteredEntries.length} of ${entries.length} item${entries.length === 1 ? "" : "s"} match`
            : `${entries.length} item${entries.length === 1 ? "" : "s"}`}
        </p>
      </div>

      <div className="min-w-0 overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="bg-card">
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
            {visibleRows.length > 0 ? (
              visibleRows.map((row) => {
                const entry = row.original;
                const isFolder = entry.type === "folder";
                const isSelected = !isFolder && entry.key === selectedKey;
                const isLoadingRow =
                  !isFolder && isFileLoading && entry.key === loadingKey;
                const actionLabel = isFolder
                  ? `Open folder ${entry.name}`
                  : `Open file ${entry.name}`;

                return (
                  <TableRow
                    key={isFolder ? entry.name : entry.key}
                    tabIndex={0}
                    aria-label={actionLabel}
                    aria-busy={isLoadingRow}
                    data-state={isSelected ? "selected" : undefined}
                    className={cn(
                      "cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
                      isSelected && "bg-primary/5",
                      isLoadingRow && "opacity-80",
                    )}
                    onClick={() => {
                      if (isFolder) {
                        onOpenFolder(entry);
                        return;
                      }

                      if (!isFileLoading) {
                        onOpenFile(entry);
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();

                        if (isFolder) {
                          onOpenFolder(entry);
                          return;
                        }

                        if (!isFileLoading) {
                          onOpenFile(entry);
                        }
                      }
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        <div className="flex items-center justify-between gap-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          {cell.column.id === "name" ? (
                            isLoadingRow ? (
                              <LoaderCircle
                                aria-hidden="true"
                                className="size-4 shrink-0 animate-spin text-muted-foreground"
                              />
                            ) : (
                              <ChevronRight
                                aria-hidden="true"
                                className="size-4 shrink-0 text-muted-foreground"
                              />
                            )
                          ) : null}
                        </div>
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={historyS3Columns.length} className="p-0">
                  <EmptyState
                    className="rounded-none border-0 py-8"
                    title={
                      hasSearchQuery ? "No matching files" : "No files in this folder"
                    }
                    description={
                      hasSearchQuery
                        ? "Try a different vehicle number or clear the search."
                        : "Choose another date folder or wait for the next Lambda capture run."
                    }
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {entries.length > 0 ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
          <div className="flex items-center gap-2">
            <Label htmlFor="s3-entry-page-size">Rows per page</Label>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                if (value) {
                  table.setPageSize(Number(value));
                  table.setPageIndex(0);
                }
              }}
            >
              <SelectTrigger id="s3-entry-page-size" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {S3_ENTRY_TABLE_PAGE_SIZES.map((size) => (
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
      ) : null}
    </div>
  );
}
