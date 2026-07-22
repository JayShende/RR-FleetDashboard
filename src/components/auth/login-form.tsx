"use client";

import { useId, useState, type FormEvent } from "react";
import { AlertCircle, LoaderCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginErrorMessages } from "@/lib/auth/login-validation";

type LoginErrorCode =
  | "INVALID_CREDENTIALS"
  | "MALFORMED_REQUEST"
  | "SERVER_ERROR";

const errorMessageByCode: Record<LoginErrorCode, string> = {
  INVALID_CREDENTIALS: loginErrorMessages.invalidCredentials,
  MALFORMED_REQUEST: loginErrorMessages.malformedRequest,
  SERVER_ERROR: loginErrorMessages.serverError,
};

function isLoginErrorCode(value: unknown): value is LoginErrorCode {
  return (
    value === "INVALID_CREDENTIALS" ||
    value === "MALFORMED_REQUEST" ||
    value === "SERVER_ERROR"
  );
}

export function LoginForm() {
  const errorId = useId();
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    setIsPending(true);
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password"),
    };

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        redirectTo?: string;
        error?: { code?: unknown };
      };

      if (response.ok && result.redirectTo === "/dashboard") {
        window.location.assign(result.redirectTo);
        return;
      }

      const code = result.error?.code;
      setErrorMessage(
        isLoginErrorCode(code)
          ? errorMessageByCode[code]
          : loginErrorMessages.serverError,
      );
    } catch {
      setErrorMessage(loginErrorMessages.serverError);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form
      action="/api/auth/login"
      method="post"
      className="space-y-4"
      aria-busy={isPending}
      onSubmit={handleSubmit}
    >
      {errorMessage ? (
        <Alert variant="destructive" id={errorId} aria-live="assertive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Sign in failed</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          disabled={isPending}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? errorId : undefined}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={isPending}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? errorId : undefined}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </Button>
    </form>
  );
}
