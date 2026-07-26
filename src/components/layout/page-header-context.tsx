"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { DashboardBreadcrumb } from "@/lib/layout/navigation";

interface PageHeaderState {
  title: string | null;
  breadcrumbs: DashboardBreadcrumb[] | null;
}

interface PageHeaderContextValue extends PageHeaderState {
  setPageHeader: (value: Partial<PageHeaderState>) => void;
  clearPageHeader: () => void;
}

const PageHeaderContext = createContext<PageHeaderContextValue | null>(null);

const EMPTY_PAGE_HEADER: PageHeaderState = {
  title: null,
  breadcrumbs: null,
};

export function PageHeaderProvider({ children }: { children: ReactNode }) {
  const [pageHeader, setPageHeaderState] =
    useState<PageHeaderState>(EMPTY_PAGE_HEADER);

  const setPageHeader = useCallback((value: Partial<PageHeaderState>) => {
    setPageHeaderState((current) => ({ ...current, ...value }));
  }, []);

  const clearPageHeader = useCallback(() => {
    setPageHeaderState(EMPTY_PAGE_HEADER);
  }, []);

  const value = useMemo(
    () => ({
      ...pageHeader,
      setPageHeader,
      clearPageHeader,
    }),
    [pageHeader, setPageHeader, clearPageHeader],
  );

  return (
    <PageHeaderContext.Provider value={value}>
      {children}
    </PageHeaderContext.Provider>
  );
}

export function usePageHeader() {
  const context = useContext(PageHeaderContext);

  if (!context) {
    throw new Error("usePageHeader must be used within PageHeaderProvider.");
  }

  return context;
}
