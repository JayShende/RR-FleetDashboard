"use client";

import { SWRConfig } from "swr";

import { swrProviderConfig } from "@/lib/swr/config";

export function Providers({ children }: { children: React.ReactNode }) {
  return <SWRConfig value={swrProviderConfig}>{children}</SWRConfig>;
}
