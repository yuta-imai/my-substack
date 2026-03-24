import { useState } from "react";
import type { PostDetail } from "~/lib/api";

export function ArticleView({ post }: { post: PostDetail }) {
  const [showOriginal, setShowOriginal] = useState(false);

  const title = showOriginal ? post.title : (post.title_ja || post.title);
  const subtitle = showOriginal ? post.subtitle : (post.subtitle_ja || post.subtitle);
  const bodyHtml = showOriginal ? post.body_html : (post.body_html_ja || post.body_html);
  const hasTranslation = !!post.title_ja || !!post.body_html_ja;

  const date = new Date(post.post_date).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <article className="max-w-3xl mx-auto">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          {post.publication?.logo_url && (
            <img src={post.publication.logo_url} alt="" className="w-6 h-6 rounded-full" />
          )}
          <span className="text-gray-400">{post.publication?.name}</span>
          <span className="text-gray-600">·</span>
          <span className="text-gray-500">{date}</span>
        </div>

        <h1 className="text-3xl font-bold mb-2">{title}</h1>
        {subtitle && <p className="text-xl text-gray-400">{subtitle}</p>}

        <div className="flex items-center gap-3 mt-4">
          {post.publishedBylines?.map((author) => (
            <div key={author.id} className="flex items-center gap-2">
              {author.photo_url && (
                <img src={author.photo_url} alt="" className="w-8 h-8 rounded-full" />
              )}
              <span className="text-sm text-gray-300">{author.name}</span>
            </div>
          ))}
        </div>
      </header>

      {/* Language toggle */}
      {hasTranslation && (
        <div className="flex items-center gap-2 mb-6 p-3 bg-gray-900 rounded-lg border border-gray-800">
          <button
            onClick={() => setShowOriginal(false)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              !showOriginal
                ? "bg-orange-600 text-white"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            日本語
          </button>
          <button
            onClick={() => setShowOriginal(true)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              showOriginal
                ? "bg-orange-600 text-white"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            Original
          </button>
        </div>
      )}

      {/* Body */}
      {bodyHtml ? (
        <div
          className="article-content text-gray-200 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: bodyHtml }}
        />
      ) : (
        <div className="text-center py-12 text-gray-500">
          <p>この記事の本文は取得できませんでした。</p>
          <a
            href={post.canonical_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-orange-400 hover:underline mt-2 inline-block"
          >
            Substack で読む →
          </a>
        </div>
      )}

      {/* Footer link */}
      <div className="mt-8 pt-6 border-t border-gray-800">
        <a
          href={post.canonical_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-orange-400 hover:underline text-sm"
        >
          Substack で原文を読む →
        </a>
      </div>
    </article>
  );
}
