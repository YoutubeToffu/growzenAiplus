import type { Business, ContentKind } from "@/lib/business";

export type BusinessProfile = Omit<Business, "id" | "website">;
export type DraftContent = { title: string; body: string };

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

export const aiConfigured = () => Boolean(process.env.OPENAI_API_KEY);

async function completeJson<T>(system: string, user: string): Promise<T> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
    }),
  });
  if (!response.ok) throw new Error(`OpenAI request failed (${response.status}).`);
  const data = await response.json();
  return JSON.parse(data.choices[0].message.content) as T;
}

const list = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").map((v) => v.trim()).filter(Boolean).slice(0, 12) : [];
const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function buildProfile(website: string, siteText: string): Promise<BusinessProfile> {
  const host = new URL(website).hostname.replace(/^www\./, "");

  if (!aiConfigured()) {
    const name = host.split(".")[0].replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return { name, summary: siteText.split("\n")[1]?.slice(0, 300) || `${name} is a local business.`, services: [], locations: [], audience: "", tone: "Friendly and professional" };
  }

  const raw = await completeJson<Record<string, unknown>>(
    "You analyse a small business website and return JSON with keys: name (string), summary (2 sentences), services (string[]), locations (string[]), audience (string), tone (short description of brand voice). Use only facts found in the text; leave arrays empty if unknown.",
    `Website: ${website}\n\nContent:\n${siteText}`,
  );
  return { name: text(raw.name, 120) || host, summary: text(raw.summary, 600), services: list(raw.services), locations: list(raw.locations), audience: text(raw.audience, 300), tone: text(raw.tone, 200) };
}

const KIND_BRIEF: Record<ContentKind, string> = {
  blog: "a helpful 400-600 word blog post (markdown, with headings) that answers a question local customers search for, written so Google and AI assistants can quote it",
  google_post: "a Google Business Profile update of 80-150 words with a clear call to action",
  social: "a short social media post (under 280 characters) with 2-3 relevant hashtags",
};

export async function generateContent(business: Business, kind: ContentKind, topic: string): Promise<DraftContent> {
  if (!aiConfigured()) {
    const subject = topic || business.services[0] || business.name;
    return {
      title: `${subject} — sample ${kind.replace("_", " ")}`,
      body: `Sample draft (set OPENAI_API_KEY for real AI output).\n\n${business.name}: ${business.summary}`,
    };
  }

  const raw = await completeJson<Record<string, unknown>>(
    `You are a marketing writer for a local business. Write ${KIND_BRIEF[kind]}. Never invent facts, prices, awards or guarantees. Return JSON: {"title": string, "body": string}.`,
    `Business: ${business.name}\nSummary: ${business.summary}\nServices: ${business.services.join(", ")}\nLocations: ${business.locations.join(", ")}\nAudience: ${business.audience}\nTone: ${business.tone}\nTopic: ${topic || "choose the most useful topic for this business"}`,
  );
  return { title: text(raw.title, 200) || "Untitled draft", body: text(raw.body, 8000) };
}

export type KeywordIdea = { keyword: string; intent: string; rationale: string };

export async function generateKeywords(business: Business): Promise<KeywordIdea[]> {
  if (!aiConfigured()) throw new Error("Set OPENAI_API_KEY to generate keyword ideas.");
  const raw = await completeJson<{ keywords?: unknown }>(
    'You are a local SEO strategist. Suggest 10 search phrases real customers would type to find this business, mixing service + location terms and question-style queries. Return JSON: {"keywords": [{"keyword": string, "intent": "informational"|"local"|"transactional", "rationale": string (one short sentence)}]}.',
    `Business: ${business.name}\nSummary: ${business.summary}\nServices: ${business.services.join(", ")}\nLocations: ${business.locations.join(", ")}\nAudience: ${business.audience}`,
  );
  if (!Array.isArray(raw.keywords)) return [];
  return raw.keywords
    .map((k: Record<string, unknown>) => ({ keyword: text(k?.keyword, 120).toLowerCase(), intent: text(k?.intent, 30) || "informational", rationale: text(k?.rationale, 240) }))
    .filter((k) => k.keyword)
    .slice(0, 12);
}

export async function generateQuestions(business: Business): Promise<string[]> {
  const raw = await completeJson<{ questions?: unknown }>(
    'Write 5 questions a potential customer might ask an AI assistant such as ChatGPT when looking for a business like this one. Do not mention the business name. Return JSON: {"questions": string[]}.',
    `Business type and services: ${business.summary} ${business.services.join(", ")}\nLocations: ${business.locations.join(", ")}`,
  );
  return list(raw.questions).slice(0, 5);
}

export async function answerQuestion(question: string): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: MODEL, messages: [{ role: "user", content: question }] }),
  });
  if (!response.ok) throw new Error(`OpenAI request failed (${response.status}).`);
  const data = await response.json();
  return String(data.choices[0].message.content ?? "").slice(0, 4000);
}

export async function generateReviewReply(business: Business, review: string, rating: number): Promise<string> {
  if (!aiConfigured()) return `Thank you for your feedback, and for choosing ${business.name}. (Set OPENAI_API_KEY for real AI replies.)`;
  const raw = await completeJson<Record<string, unknown>>(
    `You reply to customer reviews on behalf of a local business. Write a warm, concise (40-90 words) public reply in the brand tone. For low ratings apologise sincerely, avoid excuses and offer to resolve it offline. Never invent facts, refunds, discounts or policies. Return JSON: {"reply": string}.`,
    `Business: ${business.name}\nSummary: ${business.summary}\nTone: ${business.tone}\nRating: ${rating}/5\nReview: ${review}`,
  );
  return text(raw.reply, 1200) || "Thank you for your feedback.";
}

const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";

export async function generateImage(business: Business, title: string, body: string): Promise<string> {
  if (!aiConfigured()) throw new Error("Set OPENAI_API_KEY to generate images.");
  const prompt = `Clean, modern social media marketing photo/illustration for the local business "${business.name}" (${business.summary.slice(0, 200)}). Theme: ${title}. ${body.slice(0, 200)}. No text, no logos, no watermarks.`;
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    signal: AbortSignal.timeout(120_000),
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: IMAGE_MODEL, prompt, size: "1024x1024", n: 1 }),
  });
  if (!response.ok) {
    const detail = (await response.json().catch(() => null))?.error?.message;
    throw new Error(`Image request failed (${response.status})${typeof detail === "string" ? `: ${detail.slice(0, 160)}` : "."}`);
  }
  const first = (await response.json()).data?.[0];
  if (typeof first?.b64_json === "string") return first.b64_json;
  if (typeof first?.url === "string") {
    const image = await fetch(first.url, { signal: AbortSignal.timeout(60_000) });
    if (image.ok) return Buffer.from(await image.arrayBuffer()).toString("base64");
  }
  throw new Error("No image returned.");
}
