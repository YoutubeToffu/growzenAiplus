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
