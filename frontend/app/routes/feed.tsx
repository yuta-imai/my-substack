import { json, redirect } from "@remix-run/cloudflare";
import type { LoaderFunctionArgs } from "@remix-run/cloudflare";
import { useLoaderData, useSearchParams, Link, Form } from "@remix-run/react";
import { getFeed, getMe } from "~/lib/api";
import type { FeedPost } from "~/lib/api";
import { PostCard } from "~/components/PostCard";

export async function loader({ request }: LoaderFunctionArgs) {
  const cookie = request.headers.get("Cookie") || "";
  try {
    await getMe(cookie);
  } catch {
    return redirect("/login");
  }

  const url = new URL(request.url);
  const offset = Number(url.searchParams.get("offset") || "0");

  const data = await getFeed(cookie, offset, 20);
  return json(data);
}

export default function FeedPage() {
  const { posts, hasMore } = useLoaderData<typeof loader>();
  const [searchParams] = useSearchParams();
  const offset = Number(searchParams.get("offset") || "0");

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-gray-950/80 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-orange-500">Substack Reader</h1>
          <Form method="post" action="/logout">
            <button
              type="submit"
              className="text-sm text-gray-400 hover:text-gray-200 transition-colors"
            >
              ログアウト
            </button>
          </Form>
        </div>
      </header>

      {/* Feed */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {posts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>フィードに記事がありません。</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {posts.map((post: FeedPost) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {/* Pagination */}
        <div className="flex justify-center gap-4 mt-8 mb-12">
          {offset > 0 && (
            <Link
              to={`/feed?offset=${Math.max(0, offset - 20)}`}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors"
            >
              ← 前のページ
            </Link>
          )}
          {hasMore && (
            <Link
              to={`/feed?offset=${offset + 20}`}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors"
            >
              次のページ →
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
