// In production, the Worker API is accessed via the same origin or a configured URL.
// During development, it defaults to localhost:8787.
const API_BASE = (import.meta.env?.VITE_API_BASE as string) || "http://localhost:8787";

interface FetchOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
}

async function apiFetch<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (opts.cookie) {
    headers["Cookie"] = opts.cookie;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "include",
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText })) as { error?: string };
    throw new Response(error.error || "API error", { status: res.status });
  }

  // Forward Set-Cookie if present
  const result = await res.json() as T;
  (result as any).__setCookie = res.headers.get("Set-Cookie");
  return result;
}

export async function login(substackSid: string, substackLli: string) {
  return apiFetch<{ email: string; userId: number; __setCookie?: string | null }>("/api/auth/login", {
    method: "POST",
    body: { substackSid, substackLli },
  });
}

export async function getMe(cookie: string) {
  return apiFetch<{ email: string; userId: number }>("/api/auth/me", { cookie });
}

export async function logout(cookie: string) {
  return apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "DELETE", cookie });
}

export interface FeedPost {
  id: number;
  title: string;
  title_ja?: string;
  slug: string;
  subtitle?: string;
  subtitle_ja?: string;
  post_date: string;
  canonical_url: string;
  cover_image?: string;
  truncated_body_text?: string;
  truncated_body_text_ja?: string;
  publishedBylines: Array<{ id: number; name: string; photo_url?: string }>;
  publication?: { id: number; name: string; subdomain: string; logo_url?: string };
}

export async function getFeed(cookie: string, offset = 0, limit = 20) {
  return apiFetch<{ posts: FeedPost[]; hasMore: boolean }>(
    `/api/feed?offset=${offset}&limit=${limit}`,
    { cookie }
  );
}

export interface PostDetail extends FeedPost {
  body_html?: string;
  body_html_ja?: string;
}

export async function getPost(cookie: string, subdomain: string, slug: string) {
  return apiFetch<PostDetail>(`/api/post/${subdomain}/${slug}`, { cookie });
}
