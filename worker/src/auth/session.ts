import type { SubstackCookies } from "../substack/types";

interface SessionData {
  substackSid: string;
  substackLli: string;
  userId: number;
  email: string;
  createdAt: number;
}

async function deriveKey(secret: string): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new TextEncoder().encode("substack-reader"), iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encrypt(data: string, secret: string): Promise<string> {
  const key = await deriveKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(data)
  );
  const combined = new Uint8Array(iv.length + new Uint8Array(encrypted).length);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);
  return btoa(String.fromCharCode(...combined));
}

async function decrypt(encoded: string, secret: string): Promise<string> {
  const key = await deriveKey(secret);
  const combined = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  const iv = combined.slice(0, 12);
  const data = combined.slice(12);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return new TextDecoder().decode(decrypted);
}

export function generateSessionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createSession(
  kv: KVNamespace,
  secret: string,
  cookies: SubstackCookies,
  userId: number,
  email: string
): Promise<string> {
  const sessionId = generateSessionId();
  const sessionData: SessionData = {
    substackSid: cookies.substackSid,
    substackLli: cookies.substackLli,
    userId,
    email,
    createdAt: Date.now(),
  };
  const encrypted = await encrypt(JSON.stringify(sessionData), secret);
  // Session expires in 7 days
  await kv.put(`session:${sessionId}`, encrypted, { expirationTtl: 7 * 24 * 60 * 60 });
  return sessionId;
}

export async function getSession(
  kv: KVNamespace,
  secret: string,
  sessionId: string
): Promise<{ cookies: SubstackCookies; userId: number; email: string } | null> {
  const encrypted = await kv.get(`session:${sessionId}`);
  if (!encrypted) return null;
  try {
    const decrypted = await decrypt(encrypted, secret);
    const data: SessionData = JSON.parse(decrypted);
    return {
      cookies: { substackSid: data.substackSid, substackLli: data.substackLli },
      userId: data.userId,
      email: data.email,
    };
  } catch {
    return null;
  }
}

export async function deleteSession(kv: KVNamespace, sessionId: string): Promise<void> {
  await kv.delete(`session:${sessionId}`);
}
