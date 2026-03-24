interface TranslateOptions {
  apiKey: string;
  cache: KVNamespace;
}

interface OpenAIChatResponse {
  choices: Array<{
    message: { content: string };
  }>;
}

async function callOpenAI(apiKey: string, text: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a translator. Translate the following English text to natural Japanese. " +
            "If the input contains HTML, preserve all HTML tags and only translate the text content. " +
            "Do not add any explanation, just output the translation.",
        },
        { role: "user", content: text },
      ],
      temperature: 0.3,
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error ${res.status}: ${err}`);
  }
  const data = (await res.json()) as OpenAIChatResponse;
  return data.choices[0].message.content;
}

/**
 * Split HTML content into chunks at paragraph boundaries to stay within token limits.
 */
function splitHtmlIntoChunks(html: string, maxChars = 3000): string[] {
  // Split by block-level elements
  const parts = html.split(/(?=<(?:p|h[1-6]|div|blockquote|li|tr)[\s>])/i);
  const chunks: string[] = [];
  let current = "";

  for (const part of parts) {
    if (current.length + part.length > maxChars && current.length > 0) {
      chunks.push(current);
      current = part;
    } else {
      current += part;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export async function translateText(
  text: string,
  opts: TranslateOptions
): Promise<string> {
  if (!text || text.trim().length === 0) return text;

  // Check cache
  const cacheKey = `tr:${await hashText(text)}`;
  const cached = await opts.cache.get(cacheKey);
  if (cached) return cached;

  const translated = await callOpenAI(opts.apiKey, text);

  // Cache for 30 days
  await opts.cache.put(cacheKey, translated, { expirationTtl: 30 * 24 * 60 * 60 });
  return translated;
}

export async function translateHtml(
  html: string,
  opts: TranslateOptions
): Promise<string> {
  if (!html || html.trim().length === 0) return html;

  // Check cache for full HTML
  const cacheKey = `tr:html:${await hashText(html)}`;
  const cached = await opts.cache.get(cacheKey);
  if (cached) return cached;

  const chunks = splitHtmlIntoChunks(html);
  const translatedChunks = await Promise.all(
    chunks.map((chunk) => callOpenAI(opts.apiKey, chunk))
  );
  const result = translatedChunks.join("");

  await opts.cache.put(cacheKey, result, { expirationTtl: 30 * 24 * 60 * 60 });
  return result;
}

async function hashText(text: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}
