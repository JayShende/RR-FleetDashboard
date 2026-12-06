import Image from "next/image";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { readSession } from "@/lib/auth/session";
import { pageMetadata } from "@/lib/layout/site-metadata";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export const metadata: Metadata = pageMetadata.login;

export default async function LoginPage({ searchParams }: PageProps) {
  const { token } = await searchParams;
  if (await readSession()) {
    redirect("/dashboard");
  }
  if (token) {
    const params = new URLSearchParams({ token: String(token) });
    redirect(`/api/auth/session?${params.toString()}`);
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-3 text-center">
          <Image
            src="/images/header_logo.png"
            alt="Rahul Roadways"
            width={192}
            height={29}
            priority
            className="mx-auto h-auto w-full max-w-[240px] object-contain"
          />
          <p className="text-sm text-muted-foreground">
            Fleet operations dashboard
          </p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Sign in</CardTitle>
            <CardDescription>
              Enter your credentials to access live fleet data.
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-6">
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
