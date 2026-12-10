import { redirectToPath } from "@/lib/auth/redirect";
import { createSession, verifySessionToken } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const loginSecret = process.env.JWT_SECRET_Login;

  if (!token || !loginSecret) {
    return redirectToPath("/login");
  }

  const session = await verifySessionToken(token, loginSecret);

  if (
    !session ||
    session.email !== process.env.ADMIN_EMAIL?.trim().toLowerCase()
  ) {
    return redirectToPath("/login");
  }

  await createSession(session.email, process.env.JWT_SECRET as string);
  return redirectToPath("/dashboard");
}
