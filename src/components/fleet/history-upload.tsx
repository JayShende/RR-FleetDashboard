"use client";

import { useRef, useState } from "react";
import { ClipboardPaste, FileJson, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface HistoryUploadProps {
  onContentLoaded: (sourceName: string, content: string) => void;
  disabled?: boolean;
}

const PASTED_JSON_SOURCE = "pasted.json";

export function HistoryUpload({
  onContentLoaded,
  disabled = false,
}: HistoryUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [pastedJson, setPastedJson] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  function loadFile(file: File) {
    setSelectedFileName(file.name);
    setPastedJson("");

    const reader = new FileReader();

    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      onContentLoaded(file.name, content);
    };

    reader.onerror = () => {
      setSelectedFileName(null);
    };

    reader.readAsText(file);
  }

  return (
    <div className="space-y-6 rounded-lg border bg-card p-5">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">Upload day file</h3>
        <p className="text-sm text-muted-foreground">
          Upload or paste one captured JSON day file for a single vehicle. Data
          stays in your browser.
        </p>
      </div>

      <div
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25",
          disabled && "pointer-events-none opacity-50",
        )}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);

          const file = event.dataTransfer.files?.[0];

          if (file) {
            loadFile(file);
          }
        }}
      >
        <div className="flex size-10 items-center justify-center rounded-full bg-muted">
          <FileJson aria-hidden="true" className="size-5 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">Drop a JSON file here</p>
          <p className="text-xs text-muted-foreground">or choose a file below</p>
        </div>
        <Input
          ref={inputRef}
          id="fleet-history-upload"
          type="file"
          accept=".json,application/json"
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];

            if (file) {
              loadFile(file);
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <Upload aria-hidden="true" />
          Choose file
        </Button>
        {selectedFileName ? (
          <p className="text-xs text-muted-foreground">
            Selected:{" "}
            <span className="font-medium text-foreground">{selectedFileName}</span>
          </p>
        ) : null}
      </div>

      <div className="relative">
        <div aria-hidden="true" className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or paste JSON</span>
        </div>
      </div>

      <div className="space-y-3">
        <Label htmlFor="fleet-history-paste">JSON content</Label>
        <textarea
          id="fleet-history-paste"
          disabled={disabled}
          value={pastedJson}
          placeholder='[{"capturedAt":"2026-07-25T13:00:14.101Z","vehicleNumber":"MH43BX8598"}]'
          rows={6}
          className={cn(
            "w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-2 font-mono text-sm transition-colors outline-none",
            "placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
            "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50",
          )}
          onChange={(event) => setPastedJson(event.target.value)}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || pastedJson.trim().length === 0}
          onClick={() => {
            setSelectedFileName(null);
            onContentLoaded(PASTED_JSON_SOURCE, pastedJson);
          }}
        >
          <ClipboardPaste aria-hidden="true" />
          Load pasted JSON
        </Button>
      </div>
    </div>
  );
}
