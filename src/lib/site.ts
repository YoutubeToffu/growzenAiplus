import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

function isPrivateAddress(address: string): boolean {
  if (address.includes(":")) {
    const a = address.toLowerCase();
    return a === "::1" || a === "::" || a.startsWith("fc") || a.startsWith("fd") || a.startsWith("fe80") || a.startsWith("::ffff:");
  }
  const [a, b] = address.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
}

export function normalizeWebsite(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export async function assertPublicHost(hostname: string) {
  if (isIP(hostname) ? isPrivateAddress(hostname) : (await lookup(hostname, { all: true })).some((r) => isPrivateAddress(r.address))) {
    throw new Error("That address isn't publicly reachable.");
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchSiteHtml(url: string, hops = 0): Promise<string> {
  const current = new URL(url);
  if (!["http:", "https:"].includes(current.protocol)) throw new Error("Unsupported redirect.");
  await assertPublicHost(current.hostname);
  const response = await fetch(current, {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
    headers: { "user-agent": "GrowzenBot/1.0 (+business-profile)" },
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location || hops >= 5) throw new Error("Could not follow the website redirect.");
    return fetchSiteHtml(new URL(location, current).toString(), hops + 1);
  }
  if (!response.ok) throw new Error(`The website responded with status ${response.status}.`);
  return (await response.text()).slice(0, 500_000);
}

export async function fetchSiteText(origin: string): Promise<string> {
  const html = await fetchSiteHtml(origin);
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const description = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ?? "";
  return `${title}\n${description}\n${htmlToText(html)}`.slice(0, 8000);
}

export type AuditCheck = { label: string; ok: boolean; detail: string };

export async function auditSite(origin: string): Promise<AuditCheck[]> {
  const html = await fetchSiteHtml(origin);
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim() ?? "";
  const description = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1].trim() ?? "";
  const h1s = (html.match(/<h1[\s>]/gi) ?? []).length;
  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const missingAlt = imgs.filter((i) => !/\balt=["'][^"']+["']/i.test(i)).length;
  const words = htmlToText(html).split(" ").length;

  return [
    { label: "Page title", ok: title.length >= 20 && title.length <= 65, detail: title ? `${title.length} characters (aim for 20-65)` : "Missing" },
    { label: "Meta description", ok: description.length >= 70 && description.length <= 160, detail: description ? `${description.length} characters (aim for 70-160)` : "Missing" },
    { label: "Single H1 heading", ok: h1s === 1, detail: `${h1s} found` },
    { label: "Image alt text", ok: imgs.length > 0 && missingAlt === 0, detail: imgs.length ? `${missingAlt} of ${imgs.length} images missing alt text` : "No images found" },
    { label: "Mobile viewport", ok: /<meta[^>]+name=["']viewport["']/i.test(html), detail: /<meta[^>]+name=["']viewport["']/i.test(html) ? "Present" : "Missing" },
    { label: "Structured data (schema.org)", ok: /application\/ld\+json/i.test(html), detail: /application\/ld\+json/i.test(html) ? "Present" : "Not found" },
    { label: "Enough text content", ok: words >= 300, detail: `About ${words} words on the homepage` },
    { label: "Served over HTTPS", ok: origin.startsWith("https://"), detail: origin.startsWith("https://") ? "Yes" : "No" },
  ];
}
