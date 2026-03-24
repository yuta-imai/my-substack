import { redirect } from "@remix-run/cloudflare";
import type { ActionFunctionArgs } from "@remix-run/cloudflare";
import { logout } from "~/lib/api";

export async function action({ request }: ActionFunctionArgs) {
  const cookie = request.headers.get("Cookie") || "";
  try {
    await logout(cookie);
  } catch {
    // ignore errors during logout
  }
  return redirect("/login", {
    headers: {
      "Set-Cookie": "session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
    },
  });
}
