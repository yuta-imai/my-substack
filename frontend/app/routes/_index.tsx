import { redirect } from "@remix-run/cloudflare";
import type { LoaderFunctionArgs } from "@remix-run/cloudflare";
import { getMe } from "~/lib/api";

export async function loader({ request }: LoaderFunctionArgs) {
  const cookie = request.headers.get("Cookie") || "";
  try {
    await getMe(cookie);
    return redirect("/feed");
  } catch {
    return redirect("/login");
  }
}
