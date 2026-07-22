"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, RefreshCw } from "lucide-react";

import {
  resolveApiErrorPresentation,
  type ApiErrorPresentation,
} from "@/lib/api/client-error";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";

export interface ApiErrorProps {
  error: unknown;
  /** Optional override when the mapped title is too generic for the surface. */
  title?: string;
  fallbackDescription?: string;
  onRetry?: () => void;
  className?: string;
}

function shouldUseEmptyState(presentation: ApiErrorPresentation): boolean {
  return presentation.tone === "empty";
}

/**
 * Controlled API failure UI: safe copy, optional retry, session-expiry redirect.
 * Never renders secrets or raw upstream response bodies.
 */
export function ApiError({
  error,
  title,
  fallbackDescription,
  onRetry,
  className,
}: ApiErrorProps) {
  const router = useRouter();
  const presentation = resolveApiErrorPresentation(error, {
    fallbackTitle: title,
    fallbackDescription,
  });

  useEffect(() => {
    if (!presentation.sessionExpired) {
      return;
    }

    router.replace("/login");
  }, [presentation.sessionExpired, router]);

  if (shouldUseEmptyState(presentation)) {
    return (
      <EmptyState
        title={title ?? presentation.title}
        description={presentation.description}
        className={className}
      />
    );
  }

  const showRetry =
    presentation.recoverable && typeof onRetry === "function" && !presentation.sessionExpired;

  return (
    <Alert
      variant={presentation.tone === "warning" ? "default" : "destructive"}
      className={className}
    >
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{title ?? presentation.title}</AlertTitle>
      <AlertDescription>{presentation.description}</AlertDescription>
      {showRetry ? (
        <AlertAction>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
          >
            <RefreshCw aria-hidden="true" />
            Retry
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  );
}
