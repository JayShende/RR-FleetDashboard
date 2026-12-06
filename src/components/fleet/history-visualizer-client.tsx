"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Check, Cloud, History, MapPin, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";

import { HistoryUpload } from "@/components/fleet/history-upload";
import {
  HistoryReplayEmptyState,
  HistoryReplayError,
  HistoryReplayView,
} from "@/components/fleet/history-replay-view";
import { HistoryS3Browser } from "@/components/fleet/history-s3-browser";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  assertSingleVehicleUpload,
  isFleetHistoryUploadError,
  parseFleetHistoryUpload,
} from "@/lib/fleet-history/parse-upload";
import type { FleetHistorySnapshot } from "@/lib/fleet-history/types";
import { cn } from "@/lib/utils";

const UPLOAD_WIZARD_STEPS = [
  { id: "upload", label: "Upload", icon: Upload },
  { id: "review", label: "Review", icon: History },
  { id: "visualize", label: "Visualize", icon: MapPin },
] as const;

function UploadWizardSteps({ currentStep }: { currentStep: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {UPLOAD_WIZARD_STEPS.map((step, index) => {
        const Icon = step.icon;
        const isComplete = index < currentStep;
        const isCurrent = index === currentStep;

        return (
          <li key={step.id}>
            <div
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
                isCurrent && "border-primary bg-primary/5 text-foreground",
                isComplete && "border-transparent bg-muted text-foreground",
                !isCurrent && !isComplete && "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full text-xs",
                  isCurrent && "bg-primary text-primary-foreground",
                  isComplete && "bg-foreground text-background",
                  !isCurrent && !isComplete && "bg-muted-foreground/20",
                )}
              >
                {isComplete ? (
                  <Check aria-hidden="true" className="size-3" />
                ) : (
                  index + 1
                )}
              </span>
              <Icon aria-hidden="true" className="size-3.5" />
              <span className="font-medium">{step.label}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function HistoryUploadPanel() {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<FleetHistorySnapshot[] | null>(null);
  const currentStep = snapshots ? 2 : 0;

  const handleContentLoaded = useCallback((sourceName: string, content: string) => {
    try {
      const parsed = assertSingleVehicleUpload(
        parseFleetHistoryUpload(sourceName, content),
      );

      setUploadError(null);
      setFileName(sourceName === "pasted.json" ? "Pasted JSON" : sourceName);
      setSnapshots(parsed);
    } catch (error) {
      setSnapshots(null);
      setFileName(sourceName === "pasted.json" ? "Pasted JSON" : sourceName);

      if (isFleetHistoryUploadError(error)) {
        setUploadError(error.message);
        return;
      }

      setUploadError("Unable to read the fleet history JSON.");
    }
  }, []);

  return (
    <div className="space-y-6">
      <UploadWizardSteps currentStep={currentStep} />
      <HistoryUpload onContentLoaded={handleContentLoaded} />
      {uploadError ? <HistoryReplayError message={uploadError} /> : null}
      {snapshots ? (
        <HistoryReplayView snapshots={snapshots} fileName={fileName} />
      ) : (
        <HistoryReplayEmptyState />
      )}
    </div>
  );
}

export function HistoryVisualizerClient() {
  return (
    <Tabs defaultValue="s3">
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/fleet/history/query" />}
        >
          Vehicle + time range query
        </Button>
      </div>
      <TabsList>
        <TabsTrigger value="s3">
          <Cloud aria-hidden="true" data-icon="inline-start" />
          S3 files
        </TabsTrigger>
        <TabsTrigger value="upload">
          <Upload aria-hidden="true" data-icon="inline-start" />
          Upload
        </TabsTrigger>
      </TabsList>

      <TabsContent value="s3" className="mt-4">
        <HistoryS3Browser />
      </TabsContent>

      <TabsContent value="upload" className="mt-4">
        <HistoryUploadPanel />
      </TabsContent>
    </Tabs>
  );
}
