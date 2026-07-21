import { redirect } from "next/navigation";

import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import {
  AuthenticationRequiredError,
  requireSession,
} from "@/lib/auth/require-session";

async function getVerifiedSession() {
  try {
    return await requireSession();
  } catch (error) {
    if (error instanceof AuthenticationRequiredError) {
      redirect("/login");
    }

    throw error;
  }
}

export default async function ProtectedDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getVerifiedSession();

  return (
    <div className="min-h-svh min-w-0 overflow-x-clip bg-muted/25">
      <a
        href="#dashboard-content"
        className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-md bg-background px-4 py-3 font-medium shadow-md focus:translate-y-0"
      >
        Skip to dashboard content
      </a>
      <AppSidebar email={session.email} />
      <div className="flex min-h-svh min-w-0 flex-col lg:pl-64">
        <AppHeader email={session.email} />
        <main
          id="dashboard-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[100rem] min-w-0 flex-1 flex-col p-4 sm:p-6 lg:p-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
