"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Segment error boundary for protected dashboard routes.
 * Digests stay out of the operator-facing copy to avoid leaking internals.
 */
export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("Dashboard segment error.", error.name, error.digest ?? "no-digest");
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 py-10">
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertTitle>Dashboard unavailable</AlertTitle>
        <AlertDescription>
          Something went wrong while loading this page. Previous fleet data may
          still be available after you retry.
        </AlertDescription>
        <AlertAction>
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            <RefreshCw aria-hidden="true" />
            Retry
          </Button>
        </AlertAction>
      </Alert>
    </div>
  );
}
