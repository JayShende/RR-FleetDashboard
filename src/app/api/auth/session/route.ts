import { NextResponse } from "next/server";

import { createSession, verifySessionToken } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const loginSecret = process.env.JWT_SECRET_Login;

  if (!token || !loginSecret) {
    return NextResponse.redirect(new URL("/login", request.url), 303);
  }

  const session = await verifySessionToken(token, loginSecret);

  if (
    !session ||
    session.email !== process.env.ADMIN_EMAIL?.trim().toLowerCase()
  ) {
    return NextResponse.redirect(new URL("/login", request.url), 303);
  }

  await createSession(session.email, process.env.JWT_SECRET as string);
  return NextResponse.redirect(new URL("/dashboard", request.url), 303);
}
