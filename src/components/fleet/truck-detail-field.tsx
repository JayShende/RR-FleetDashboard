import { Info } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface TruckDetailFieldProps {
  label: string;
  value: string;
  availabilityNote?: string | null;
  valueClassName?: string;
}

export function TruckDetailField({
  label,
  value,
  availabilityNote,
  valueClassName,
}: TruckDetailFieldProps) {
  return (
    <div className="grid gap-1 sm:grid-cols-[minmax(0,11rem)_1fr] sm:items-start sm:gap-3">
      <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <span>{label}</span>
        {availabilityNote ? (
          <Tooltip>
            <TooltipTrigger
              aria-label={`About ${label}`}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Info aria-hidden="true" className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent>{availabilityNote}</TooltipContent>
          </Tooltip>
        ) : null}
      </dt>
      <dd className={cn("text-sm font-medium", valueClassName)}>{value}</dd>
    </div>
  );
}
