"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Eye, LoaderCircle, Search } from "lucide-react";

import { IstDateTimePicker } from "@/components/fleet/ist-datetime-picker";
import {
  HistoryReplayEmptyState,
  HistoryReplayError,
  HistoryReplayView,
} from "@/components/fleet/history-replay-view";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  fetchFleetHistoryS3Range,
  FleetHistoryS3FetchError,
} from "@/lib/api/fleet-history-s3";
import {
  buildHistoryRangeQuerySearchParams,
  parseHistoryRangeQuerySearchParams,
  type HistoryRangeQueryParams,
} from "@/lib/fleet-history/history-range-query-params";
import { formatIstTimestamp, parseIstDateTimeLocal } from "@/lib/fleet-history/ist-datetime";
import type { FleetHistorySnapshot } from "@/lib/fleet-history/types";

function downloadTextFile(fileName: string, content: string) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function formatMergedJson(snapshots: FleetHistorySnapshot[]): string {
  return JSON.stringify(snapshots, null, 2);
}

function syncHistoryRangeQueryUrl(pathname: string, params: HistoryRangeQueryParams) {
  const search = buildHistoryRangeQuerySearchParams(params).toString();
  const nextUrl = search ? `${pathname}?${search}` : pathname;
  window.history.replaceState(null, "", nextUrl);
}

export function HistoryRangeQueryClient() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [fromValue, setFromValue] = useState("");
  const [toValue, setToValue] = useState("");
  const [urlParamWarning, setUrlParamWarning] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastAutoRunSearchRef = useRef<string | null>(null);
  const [snapshots, setSnapshots] = useState<FleetHistorySnapshot[] | null>(null);
  const [sourceSummary, setSourceSummary] = useState<string | null>(null);
  const [queryLabel, setQueryLabel] = useState<string | null>(null);
  const [downloadFileName, setDownloadFileName] = useState<string | null>(null);
  const [isRawDialogOpen, setIsRawDialogOpen] = useState(false);

  const fromMs = parseIstDateTimeLocal(fromValue);
  const toMs = parseIstDateTimeLocal(toValue);
  const rangeReversed = fromMs !== null && toMs !== null && toMs < fromMs;

  const mergedJson = useMemo(
    () => (snapshots ? formatMergedJson(snapshots) : null),
    [snapshots],
  );

  const formattedRawContent = useMemo(() => {
    if (!mergedJson) {
      return "";
    }

    try {
      return JSON.stringify(JSON.parse(mergedJson), null, 2);
    } catch {
      return mergedJson;
    }
  }, [mergedJson]);

  async function runQuery(queryOverride?: HistoryRangeQueryParams) {
    setError(null);
    setSnapshots(null);
    setSourceSummary(null);
    setQueryLabel(null);
    setDownloadFileName(null);

    const trimmedVehicle = (queryOverride?.vehicle ?? vehicleNumber).trim();
    const effectiveFrom = queryOverride?.from ?? fromValue;
    const effectiveTo = queryOverride?.to ?? toValue;
    const effectiveFromMs = parseIstDateTimeLocal(effectiveFrom);
    const effectiveToMs = parseIstDateTimeLocal(effectiveTo);

    if (!trimmedVehicle) {
      setError("Enter a vehicle registration number.");
      return;
    }

    if (effectiveFromMs === null || effectiveToMs === null) {
      setError("Select both start and end timestamps in IST.");
      return;
    }

    if (effectiveToMs < effectiveFromMs) {
      setError("End timestamp must be the same as or after the start timestamp.");
      return;
    }

    syncHistoryRangeQueryUrl(pathname, {
      vehicle: trimmedVehicle,
      from: effectiveFrom,
      to: effectiveTo,
    });

    setIsLoading(true);

    try {
      const result = await fetchFleetHistoryS3Range(
        trimmedVehicle,
        effectiveFrom,
        effectiveTo,
      );
      setSnapshots(result.snapshots);

      const loadedDays = result.sources.filter((source) => source.status === "ok");
      const missingDays = result.sources.filter((source) => source.status === "missing");
      const invalidDays = result.sources.filter((source) => source.status === "invalid");

      const parts = [
        `${result.snapshots.length} snapshot(s) between your selected times from ${loadedDays.length} day file(s).`,
      ];

      if (missingDays.length > 0) {
        parts.push(`${missingDays.length} day(s) had no file in S3.`);
      }

      if (invalidDays.length > 0) {
        parts.push(`${invalidDays.length} day file(s) could not be parsed.`);
      }

      setSourceSummary(parts.join(" "));
      setQueryLabel(
        `${trimmedVehicle} — ${formatIstTimestamp(new Date(result.fromMs).toISOString()) ?? effectiveFrom} to ${formatIstTimestamp(new Date(result.toMs).toISOString()) ?? effectiveTo}`,
      );
      setDownloadFileName(
        `${trimmedVehicle.replace(/\s+/g, "_")}-history-range.json`,
      );
    } catch (fetchError) {
      setSnapshots(null);

      if (fetchError instanceof FleetHistoryS3FetchError) {
        setError(fetchError.message);
        return;
      }

      setError("Unable to load fleet history for that range.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const parsed = parseHistoryRangeQuerySearchParams(searchParams);

    if (parsed.kind === "absent") {
      setUrlParamWarning(null);
      return;
    }

    if (parsed.kind === "invalid") {
      setUrlParamWarning(parsed.message);

      if (parsed.partial.vehicle !== undefined) {
        setVehicleNumber(parsed.partial.vehicle);
      }

      if (parsed.partial.from !== undefined) {
        setFromValue(parsed.partial.from);
      }

      if (parsed.partial.to !== undefined) {
        setToValue(parsed.partial.to);
      }

      return;
    }

    setUrlParamWarning(null);
    setVehicleNumber(parsed.params.vehicle);
    setFromValue(parsed.params.from);
    setToValue(parsed.params.to);

    const searchKey = searchParams.toString();

    if (lastAutoRunSearchRef.current === searchKey) {
      return;
    }

    lastAutoRunSearchRef.current = searchKey;
    void runQuery(parsed.params);
  }, [searchParams]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Loads S3 day files for every overlapping IST date in your range, keeps only
          snapshots between your start and end IST times, and replays that window on
          the map.
        </p>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/fleet/history" />}
        >
          Browse S3 folders
        </Button>
      </div>

      <section className="space-y-4 rounded-lg border bg-card p-4">
        <div className="space-y-1">
          <h2 className="text-sm font-medium">Query S3 by vehicle and time range</h2>
          <p className="text-sm text-muted-foreground">
            Times are India Standard Time. Only snapshots with captured times inside your
            from and to window are merged, plotted, and included in the JSON export.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2 lg:col-span-2">
            <Label htmlFor="history-range-vehicle">Vehicle registration</Label>
            <Input
              id="history-range-vehicle"
              value={vehicleNumber}
              onChange={(event) => setVehicleNumber(event.target.value)}
              placeholder="e.g. MH04LE8924"
              autoComplete="off"
            />
          </div>
          <IstDateTimePicker
            id="history-range-from"
            heading="From (IST)"
            value={fromValue}
            onChange={setFromValue}
          />
          <IstDateTimePicker
            id="history-range-to"
            heading="To (IST)"
            value={toValue}
            onChange={setToValue}
          />
        </div>

        {urlParamWarning ? (
          <Alert variant="destructive">
            <AlertDescription>{urlParamWarning}</AlertDescription>
          </Alert>
        ) : null}

        {rangeReversed ? (
          <Alert variant="destructive">
            <AlertDescription>
              End timestamp must be the same as or after the start timestamp.
            </AlertDescription>
          </Alert>
        ) : null}

        <Button type="button" onClick={() => void runQuery()} disabled={isLoading}>
          {isLoading ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Search aria-hidden="true" className="size-4" />
          )}
          Load history
        </Button>
      </section>

      {error ? <HistoryReplayError message={error} /> : null}

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Loading S3 day files for this range...
        </div>
      ) : null}

      {sourceSummary && !error ? (
        <Alert>
          <AlertDescription>{sourceSummary}</AlertDescription>
        </Alert>
      ) : null}

      {snapshots && mergedJson ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsRawDialogOpen(true)}
            >
              <Eye aria-hidden="true" />
              View merged JSON
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                downloadTextFile(downloadFileName ?? "fleet-history-range.json", mergedJson)
              }
            >
              <Download aria-hidden="true" />
              Download JSON
            </Button>
          </div>

          <HistoryReplayView
            snapshots={snapshots}
            fileName={queryLabel}
            sourceLabel="S3 range query"
          />
        </>
      ) : !isLoading && !error ? (
        <HistoryReplayEmptyState />
      ) : null}

      <Dialog open={isRawDialogOpen} onOpenChange={setIsRawDialogOpen}>
        <DialogContent className="max-h-[85vh] max-w-4xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>{queryLabel ?? "Merged fleet history"}</DialogTitle>
            <DialogDescription>
              Snapshots merged from all overlapping S3 day files for this query.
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