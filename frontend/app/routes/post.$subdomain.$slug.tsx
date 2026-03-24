import { json, redirect } from "@remix-run/cloudflare";
import type { LoaderFunctionArgs } from "@remix-run/cloudflare";
import { useLoaderData, Link } from "@remix-run/react";
import { getPost, getMe } from "~/lib/api";
import { ArticleView } from "~/components/ArticleView";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const cookie = request.headers.get("Cookie") || "";
  try {
    await getMe(cookie);
  } catch {
    return redirect("/login");
  }

  const { subdomain, slug } = params;
  if (!subdomain || !slug) {
    throw new Response("Not Found", { status: 404 });
  }

  const post = await getPost(cookie, subdomain, slug);
  return json(post);
}

export default function PostPage() {
  const post = useLoaderData<typeof loader>();

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-gray-950/80 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-4">
          <Link
            to="/feed"
            className="text-gray-400 hover:text-gray-200 transition-colors text-sm"
          >
            ← フィードに戻る
          </Link>
          <h1 className="text-xl font-bold text-orange-500">Substack Reader</h1>
        </div>
      </header>

      {/* Article */}
      <main className="px-4 py-8">
        <ArticleView post={post} />
      </main>
    </div>
  );
}
