import { Link } from "@remix-run/react";
import type { FeedPost } from "~/lib/api";

export function PostCard({ post }: { post: FeedPost }) {
  const subdomain = post.publication?.subdomain || "unknown";
  const date = new Date(post.post_date).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <article className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden hover:border-gray-700 transition-colors">
      {post.cover_image && (
        <img
          src={post.cover_image}
          alt=""
          className="w-full h-48 object-cover"
          loading="lazy"
        />
      )}
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          {post.publication?.logo_url && (
            <img
              src={post.publication.logo_url}
              alt=""
              className="w-5 h-5 rounded-full"
            />
          )}
          <span className="text-sm text-gray-400">
            {post.publication?.name || subdomain}
          </span>
          <span className="text-gray-600">·</span>
          <span className="text-sm text-gray-500">{date}</span>
        </div>

        <Link
          to={`/post/${subdomain}/${post.slug}`}
          className="block group"
        >
          <h2 className="text-lg font-semibold text-gray-100 group-hover:text-orange-400 transition-colors mb-1">
            {post.title_ja || post.title}
          </h2>
          {post.title_ja && post.title_ja !== post.title && (
            <p className="text-sm text-gray-500 mb-2">{post.title}</p>
          )}
        </Link>

        {(post.subtitle_ja || post.subtitle) && (
          <p className="text-gray-400 text-sm mb-3">
            {post.subtitle_ja || post.subtitle}
          </p>
        )}

        {(post.truncated_body_text_ja || post.truncated_body_text) && (
          <p className="text-gray-500 text-sm line-clamp-3">
            {post.truncated_body_text_ja || post.truncated_body_text}
          </p>
        )}

        <div className="mt-3 flex items-center gap-2">
          {post.publishedBylines?.map((author) => (
            <span key={author.id} className="text-xs text-gray-500">
              {author.name}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
