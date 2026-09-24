"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import {
  ChevronRight,
  Download,
  Eye,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  HistoryReplayEmptyState,
  HistoryReplayError,
  HistoryReplayView,
} from "@/components/fleet/history-replay-view";
import { HistoryS3EntryTable } from "@/components/fleet/history-s3-entry-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  FLEET_HISTORY_S3_BROWSE_KEY,
  fetchFleetHistoryS3Browse,
  fetchFleetHistoryS3File,
  FleetHistoryS3FetchError,
} from "@/lib/api/fleet-history-s3";
import {
  MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH,
  normalizeFleetHistorySearchQuery,
} from "@/lib/fleet-history/s3-search";
import type { FleetHistoryS3BrowseEntry } from "@/lib/fleet-history/s3-storage";
import {
  assertSingleVehicleUpload,
  isFleetHistoryUploadError,
  parseFleetHistoryUpload,
} from "@/lib/fleet-history/parse-upload";
import type { FleetHistorySnapshot } from "@/lib/fleet-history/types";
import { cn } from "@/lib/utils";

function downloadTextFile(fileName: string, content: string) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function buildBrowseKey(prefix?: string, query?: string): string {
  const params = new URLSearchParams();

  if (prefix) {
    params.set("prefix", prefix);
  }

  if (query) {
    params.set("q", query);
  }

  const search = params.toString();
  return search.length > 0
    ? `${FLEET_HISTORY_S3_BROWSE_KEY}?${search}`
    : FLEET_HISTORY_S3_BROWSE_KEY;
}

export function HistoryS3Browser() {
  const [currentPrefix, setCurrentPrefix] = useState<string | undefined>(undefined);
  const browseKey = useMemo(() => buildBrowseKey(currentPrefix), [currentPrefix]);
  const {
    data: browseState,
    error: browseRequestError,
    isLoading: isBrowseLoading,
    mutate: refreshBrowse,
  } = useSWR(
    browseKey,
    () => fetchFleetHistoryS3Browse(currentPrefix),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );
  const browseError =
    browseRequestError instanceof FleetHistoryS3FetchError
      ? browseRequestError.message
      : browseRequestError
        ? "Unable to browse fleet history files in S3."
        : null;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [rawContent, setRawContent] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<FleetHistorySnapshot[] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isFileLoading, setIsFileLoading] = useState(false);
  const [isRawDialogOpen, setIsRawDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  const folderHasChildren = browseState?.entries.some((entry) => entry.type === "folder") ?? false;
  const nestedSearchQuery = normalizeFleetHistorySearchQuery(debouncedSearchQuery);
  const nestedSearchEnabled =
    folderHasChildren &&
    nestedSearchQuery.length >= MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH;
  const searchKey = nestedSearchEnabled
    ? buildBrowseKey(currentPrefix, debouncedSearchQuery.trim())
    : null;
  const {
    data: searchState,
    error: searchRequestError,
    isLoading: isSearchLoading,
  } = useSWR(
    searchKey,
    () => fetchFleetHistoryS3Browse(currentPrefix, debouncedSearchQuery.trim()),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );
  const searchError =
    searchRequestError instanceof FleetHistoryS3FetchError
      ? searchRequestError.message
      : searchRequestError
        ? "Unable to search fleet history files in S3."
        : null;
  const isNestedSearchPending =
    folderHasChildren && searchQuery.trim() !== debouncedSearchQuery.trim();

  const loadBrowse = useCallback((prefix?: string) => {
    setCurrentPrefix(prefix);
    setSearchQuery("");
    setDebouncedSearchQuery("");
  }, []);

  const loadFile = useCallback(async (entry: FleetHistoryS3BrowseEntry) => {
    if (!entry.key) {
      return;
    }

    setIsFileLoading(true);
    setFileError(null);
    setSelectedKey(entry.key);
    setSelectedFileName(entry.name);
    setSnapshots(null);
    setRawContent(null);

    try {
      const file = await fetchFleetHistoryS3File(entry.key);
      setRawContent(file.content);

      const parsed = assertSingleVehicleUpload(
        parseFleetHistoryUpload(entry.name, file.content),
      );
      setSnapshots(parsed);
    } catch (error) {
      setSnapshots(null);
      setRawContent(null);

      if (isFleetHistoryUploadError(error)) {
        setFileError(error.message);
        return;
      }

      setFileError(
        error instanceof FleetHistoryS3FetchError
          ? error.message
          : "Unable to open the selected S3 file.",
      );
    } finally {
      setIsFileLoading(false);
    }
  }, []);

  const formattedRawContent = useMemo(() => {
    if (!rawContent) {
      return "";
    }

    try {
      return `${JSON.stringify(JSON.parse(rawContent), null, 2)}\n`;
    } catch {
      return rawContent;
    }
  }, [rawContent]);

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-medium">S3 captured files</h3>
            <p className="text-sm text-muted-foreground">
              Browse Lambda-generated day files by date, or search a vehicle number
              from the root, year, or month folder.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBrowseLoading}
            onClick={() => void refreshBrowse()}
          >
            {isBrowseLoading ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            Refresh
          </Button>
        </div>

        {browseError ? (
          <HistoryReplayError message={browseError} />
        ) : isBrowseLoading && !browseState ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Loading S3 folders...
          </div>
        ) : browseState ? (
          <>
            <nav aria-label="S3 folder path" className="flex flex-wrap items-center gap-1 text-sm">
              {browseState.breadcrumbs.map((crumb, index) => (
                <div key={crumb.prefix} className="flex items-center gap-1">
                  {index > 0 ? (
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 text-muted-foreground"
                    />
                  ) : null}
                  <button
                    type="button"
                    className={cn(
                      "rounded px-1.5 py-0.5 transition-colors hover:bg-muted",
                      index === browseState.breadcrumbs.length - 1
                        ? "font-medium text-foreground"
                        : "text-muted-foreground",
                    )}
                    onClick={() => loadBrowse(crumb.prefix)}
                  >
                    {crumb.label}
                  </button>
                </div>
              ))}
            </nav>

            {browseState.entries.length === 0 ? (
              <EmptyState
                title="No files in this folder"
                description="Choose another date folder or wait for the next Lambda capture run."
              />
            ) : (
              <HistoryS3EntryTable
                key={browseState.prefix}
                entries={browseState.entries}
                selectedKey={selectedKey}
                isFileLoading={isFileLoading}
                loadingKey={selectedKey}
                nestedSearch={
                  folderHasChildren
                    ? {
                        query: searchQuery,
                        onQueryChange: setSearchQuery,
                        entries: searchState?.entries ?? [],
                        isLoading: nestedSearchEnabled
                          ? isSearchLoading || isNestedSearchPending
                          : isNestedSearchPending &&
                            normalizeFleetHistorySearchQuery(searchQuery).length >=
                              MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH,
                        error: searchError,
                        truncated: searchState?.truncated ?? false,
                        minQueryLength: MIN_FLEET_HISTORY_SEARCH_QUERY_LENGTH,
                      }
                    : undefined
                }
                onOpenFolder={(entry) => {
                  const nextPrefix = `${browseState.prefix}${entry.name}/`;
                  loadBrowse(nextPrefix);
                }}
                onOpenFile={(entry) => {
                  void loadFile(entry);
                }}
              />
            )}
          </>
        ) : null}
      </section>

      {fileError ? <HistoryReplayError message={fileError} /> : null}

      {isFileLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Loading selected file...
        </div>
      ) : null}

      {snapshots && rawContent ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsRawDialogOpen(true)}
            >
              <Eye aria-hidden="true" />
              View raw JSON
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => downloadTextFile(selectedFileName ?? "fleet-history.json", rawContent)}
            >
              <Download aria-hidden="true" />
              Download file
            </Button>
          </div>

          <HistoryReplayView
            snapshots={snapshots}
            fileName={selectedFileName}
            sourceLabel="S3 captured history"
          />
        </>
      ) : !isFileLoading && !fileError ? (
        <HistoryReplayEmptyState />
      ) : null}

      <Dialog open={isRawDialogOpen} onOpenChange={setIsRawDialogOpen}>
        <DialogContent className="max-h-[85vh] max-w-4xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>{selectedFileName ?? "Fleet history file"}</DialogTitle>
            <DialogDescription>
              Raw JSON content loaded from S3 for inspection.
            </DialogDescription>
          </DialogHeader>
          <pre className="max-h-[60vh] overflow-auto rounded-lg border bg-muted/40 p-4 font-mono text-xs whitespace-pre-wrap">
            {formattedRawContent}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}
