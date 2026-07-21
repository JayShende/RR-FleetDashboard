import { LogOut, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";

interface UserMenuProps {
  email: string;
  compact?: boolean;
}

export function UserMenu({ email, compact = false }: UserMenuProps) {
  return (
    <div
      className={
        compact
          ? "flex min-w-0 items-center gap-2"
          : "flex min-w-0 items-center gap-3 rounded-lg border border-sidebar-border bg-background/60 p-2"
      }
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-sidebar-accent-foreground">
        <UserRound aria-hidden="true" className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">Signed in as</p>
        <p className="truncate text-sm font-medium" title={email}>
          {email}
        </p>
      </div>
      <form action="/api/auth/logout" method="post">
        <Button
          type="submit"
          variant="ghost"
          size="icon-lg"
          className="size-11"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
