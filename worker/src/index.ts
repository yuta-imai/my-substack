import { Hono } from "hono";
import { cors } from "hono/cors";
import { verifyAuth, getSubscriptions, getFeed, getPost } from "./substack/client";
import { createSession, getSession, deleteSession } from "./auth/session";
import { translateText, translateHtml } from "./translate";
import type { SubstackCookies } from "./substack/types";

type Bindings = {
  SESSIONS: KVNamespace;
  TRANSLATION_CACHE: KVNamespace;
  OPENAI_API_KEY: string;
  SESSION_SECRET: string;
  FRONTEND_ORIGIN: string;
};

const app = new Hono<{ Bindings: Bindings }>();

// CORS
app.use(
  "/api/*",
  cors({
    origin: (origin, c) => c.env.FRONTEND_ORIGIN || origin,
    credentials: true,
    allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

// Helper: extract session from cookie
async function requireSession(c: any) {
  const cookie = c.req.header("Cookie") || "";
  const match = cookie.match(/session=([a-f0-9]+)/);
  if (!match) return null;
  return getSession(c.env.SESSIONS, c.env.SESSION_SECRET, match[1]);
}

// Health check
app.get("/api/health", (c) => c.json({ status: "ok" }));

// Login: validate Substack cookies and create a session
app.post("/api/auth/login", async (c) => {
  const body = await c.req.json<{ substackSid: string; substackLli: string }>();
  if (!body.substackSid || !body.substackLli) {
    return c.json({ error: "substackSid and substackLli are required" }, 400);
  }

  const cookies: SubstackCookies = {
    substackSid: body.substackSid,
    substackLli: body.substackLli,
  };

  const auth = await verifyAuth(cookies);
  if (!auth.valid || !auth.userId || !auth.email) {
    return c.json({ error: "Invalid Substack credentials" }, 401);
  }

  const sessionId = await createSession(
    c.env.SESSIONS,
    c.env.SESSION_SECRET,
    cookies,
    auth.userId,
    auth.email
  );

  c.header(
    "Set-Cookie",
    `session=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`
  );

  return c.json({ email: auth.email, userId: auth.userId });
});

// Check current session
app.get("/api/auth/me", async (c) => {
  const session = await requireSession(c);
  if (!session) return c.json({ error: "Not authenticated" }, 401);
  return c.json({ email: session.email, userId: session.userId });
});

// Logout
app.delete("/api/auth/logout", async (c) => {
  const cookie = c.req.header("Cookie") || "";
  const match = cookie.match(/session=([a-f0-9]+)/);
  if (match) {
    await deleteSession(c.env.SESSIONS, match[1]);
  }
  c.header("Set-Cookie", "session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return c.json({ ok: true });
});

// Get subscriptions
app.get("/api/subscriptions", async (c) => {
  const session = await requireSession(c);
  if (!session) return c.json({ error: "Not authenticated" }, 401);

  const subs = await getSubscriptions(session.cookies);
  return c.json(subs);
});

// Get feed (with Japanese translation for titles/subtitles)
app.get("/api/feed", async (c) => {
  const session = await requireSession(c);
  if (!session) return c.json({ error: "Not authenticated" }, 401);

  const offset = Number(c.req.query("offset") || "0");
  const limit = Number(c.req.query("limit") || "20");

  const { posts, hasMore } = await getFeed(session.cookies, offset, limit);

  const translateOpts = { apiKey: c.env.OPENAI_API_KEY, cache: c.env.TRANSLATION_CACHE };

  // Translate titles and subtitles in parallel
  const translatedPosts = await Promise.all(
    posts.map(async (post) => {
      const [title_ja, subtitle_ja, truncated_ja] = await Promise.all([
        translateText(post.title, translateOpts),
        post.subtitle ? translateText(post.subtitle, translateOpts) : Promise.resolve(undefined),
        post.truncated_body_text
          ? translateText(post.truncated_body_text.slice(0, 300), translateOpts)
          : Promise.resolve(undefined),
      ]);
      return { ...post, title_ja, subtitle_ja, truncated_body_text_ja: truncated_ja };
    })
  );

  return c.json({ posts: translatedPosts, hasMore });
});

// Get single post with translated body
app.get("/api/post/:subdomain/:slug", async (c) => {
  const session = await requireSession(c);
  if (!session) return c.json({ error: "Not authenticated" }, 401);

  const { subdomain, slug } = c.req.param();
  const post = await getPost(session.cookies, subdomain, slug);

  const translateOpts = { apiKey: c.env.OPENAI_API_KEY, cache: c.env.TRANSLATION_CACHE };

  const [title_ja, subtitle_ja, body_html_ja] = await Promise.all([
    translateText(post.title, translateOpts),
    post.subtitle ? translateText(post.subtitle, translateOpts) : Promise.resolve(undefined),
    post.body_html ? translateHtml(post.body_html, translateOpts) : Promise.resolve(undefined),
  ]);

  return c.json({ ...post, title_ja, subtitle_ja, body_html_ja });
});

export default app;
