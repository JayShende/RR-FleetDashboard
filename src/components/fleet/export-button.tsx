"use client";

import { Download } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FLEET_EXPORT_PATH = "/api/fleet/export.csv";

export function FleetExportButton() {
  return (
    <a
      href={FLEET_EXPORT_PATH}
      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
    >
      <Download aria-hidden="true" />
      Export current fleet CSV
    </a>
  );
}
