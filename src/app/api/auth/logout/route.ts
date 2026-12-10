import { redirectToPath } from "@/lib/auth/redirect";
import { deleteSession } from "@/lib/auth/session";

export async function POST() {
  await deleteSession();
  return redirectToPath("/login");
}
