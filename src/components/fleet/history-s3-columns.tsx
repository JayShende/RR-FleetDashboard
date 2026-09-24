"use client";

import type { ColumnDef, HeaderContext } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, FileJson, Folder } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { FleetHistoryS3BrowseEntry } from "@/lib/fleet-history/s3-storage";

export const S3_ENTRY_TABLE_PAGE_SIZES = [10, 25, 50] as const;
export const DEFAULT_S3_ENTRY_TABLE_PAGE_SIZE = 25;

function compareWithMissingLast(
  left: number | undefined,
  right: number | undefined,
): number {
  const leftAvailable = left !== undefined;
  const rightAvailable = right !== undefined;

  if (!leftAvailable && !rightAvailable) {
    return 0;
  }

  if (!leftAvailable) {
    return 1;
  }

  if (!rightAvailable) {
    return -1;
  }

  return left - right;
}

function compareTimestamps(
  left: string | undefined,
  right: string | undefined,
): number {
  const leftTimestamp = left ? Date.parse(left) : Number.NaN;
  const rightTimestamp = right ? Date.parse(right) : Number.NaN;
  const leftAvailable = Number.isFinite(leftTimestamp);
  const rightAvailable = Number.isFinite(rightTimestamp);

  if (!leftAvailable && !rightAvailable) {
    return 0;
  }

  if (!leftAvailable) {
    return 1;
  }

  if (!rightAvailable) {
    return -1;
  }

  return leftTimestamp - rightTimestamp;
}

function SortableHeader({
  label,
  column,
}: {
  label: string;
  column: HeaderContext<FleetHistoryS3BrowseEntry, unknown>["column"];
}) {
  const sorted = column.getIsSorted();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 h-8 px-2 font-medium"
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUp aria-hidden="true" />
      ) : sorted === "desc" ? (
        <ArrowDown aria-hidden="true" />
      ) : (
        <ArrowUpDown aria-hidden="true" className="text-muted-foreground" />
      )}
      <span className="sr-only">
        {sorted === "asc"
          ? ", sorted ascending"
          : sorted === "desc"
            ? ", sorted descending"
            : ", not sorted"}
      </span>
    </Button>
  );
}

export function formatS3EntryBytes(size: number | undefined): string {
  if (size === undefined) {
    return "—";
  }

  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatS3EntryTimestamp(value: string | undefined): string {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export const historyS3Columns: ColumnDef<FleetHistoryS3BrowseEntry>[] = [
  {
    id: "name",
    accessorKey: "name",
    header: ({ column }) => <SortableHeader label="Name" column={column} />,
    cell: ({ row }) => {
      const entry = row.original;
      const Icon = entry.type === "folder" ? Folder : FileJson;

      const showPath =
        entry.relativePath !== undefined && entry.relativePath !== entry.name;

      return (
        <div className="flex min-w-0 items-center gap-2">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <span className="block truncate font-medium">{entry.name}</span>
            {showPath ? (
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {entry.relativePath}
              </span>
            ) : null}
          </div>
        </div>
      );
    },
    sortingFn: (left, right) =>
      left.original.name.localeCompare(right.original.name, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
  },
  {
    id: "lastModified",
    accessorFn: (entry) => entry.lastModified,
    header: ({ column }) => (
      <SortableHeader label="Last modified" column={column} />
    ),
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatS3EntryTimestamp(row.original.lastModified)}
      </span>
    ),
    sortingFn: (left, right) =>
      compareTimestamps(left.original.lastModified, right.original.lastModified),
  },
  {
    id: "size",
    accessorFn: (entry) => entry.size,
    header: ({ column }) => <SortableHeader label="Size" column={column} />,
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatS3EntryBytes(row.original.size)}
      </span>
    ),
    sortingFn: (left, right) =>
      compareWithMissingLast(left.original.size, right.original.size),
  },
];
