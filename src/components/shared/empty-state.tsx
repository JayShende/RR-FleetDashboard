import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Compact inline note (e.g. missing address) instead of a full empty block. */
  compact?: boolean;
}

/**
 * Shared empty / non-error unavailable state for fleet and trip surfaces.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  if (compact) {
    return (
      <p
        role="status"
        className={cn("text-sm text-muted-foreground", className)}
      >
        <span className="font-medium text-foreground">{title}</span>
        {description ? <> — {description}</> : null}
      </p>
    );
  }

  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center",
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        {icon ?? (
          <Inbox aria-hidden="true" className="size-5 text-muted-foreground" />
        )}
      </div>
      <div className="max-w-md space-y-1.5">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
