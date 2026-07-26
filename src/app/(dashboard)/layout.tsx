import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  AuthenticationRequiredError,
  requireSession,
} from "@/lib/auth/require-session";
import { redirect } from "next/navigation";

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
    <div className="min-h-svh min-w-0 overflow-x-clip">
      <DashboardShell email={session.email}>{children}</DashboardShell>
    </div>
  );
}
