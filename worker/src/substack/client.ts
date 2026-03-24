import type { SubstackCookies, SubstackPost, SubstackSubscription } from "./types";

const SUBSTACK_BASE = "https://substack.com";
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function buildHeaders(cookies: SubstackCookies): Record<string, string> {
  return {
    "User-Agent": USER_AGENT,
    Accept: "application/json",
    Cookie: `substack.sid=${cookies.substackSid}; substack.lli=${cookies.substackLli}`,
  };
}

export async function verifyAuth(cookies: SubstackCookies): Promise<{ valid: boolean; userId?: number; email?: string }> {
  const res = await fetch(`${SUBSTACK_BASE}/api/v1/user/self`, {
    headers: buildHeaders(cookies),
  });
  if (!res.ok) return { valid: false };
  const data = (await res.json()) as Record<string, unknown>;
  if (!data.id) return { valid: false };
  return { valid: true, userId: data.id as number, email: data.email as string };
}

export async function getSubscriptions(cookies: SubstackCookies): Promise<SubstackSubscription[]> {
  const res = await fetch(`${SUBSTACK_BASE}/api/v1/reader/subscriptions`, {
    headers: buildHeaders(cookies),
  });
  if (!res.ok) throw new Error(`Failed to get subscriptions: ${res.status}`);
  const data = (await res.json()) as SubstackSubscription[];
  return data;
}

export async function getFeed(
  cookies: SubstackCookies,
  offset = 0,
  limit = 20
): Promise<{ posts: SubstackPost[]; hasMore: boolean }> {
  const url = new URL(`${SUBSTACK_BASE}/api/v1/reader/posts`);
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("limit", String(limit));

  const res = await fetch(url.toString(), {
    headers: buildHeaders(cookies),
  });
  if (!res.ok) throw new Error(`Failed to get feed: ${res.status}`);

  const posts = (await res.json()) as SubstackPost[];
  return { posts, hasMore: posts.length === limit };
}

export async function getPost(
  cookies: SubstackCookies,
  subdomain: string,
  slug: string
): Promise<SubstackPost> {
  const baseUrl = `https://${subdomain}.substack.com`;
  const res = await fetch(`${baseUrl}/api/v1/posts/${slug}`, {
    headers: buildHeaders(cookies),
  });
  if (!res.ok) throw new Error(`Failed to get post: ${res.status}`);
  return (await res.json()) as SubstackPost;
}
