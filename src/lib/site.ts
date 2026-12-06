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

async function assertPublicHost(hostname: string) {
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

export async function fetchSiteText(origin: string): Promise<string> {
  await assertPublicHost(new URL(origin).hostname);
  const response = await fetch(origin, {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
    headers: { "user-agent": "GrowzenBot/1.0 (+business-profile)" },
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location) throw new Error("The website redirected without a destination.");
    const target = normalizeWebsite(new URL(location, origin).toString());
    if (!target || target === origin) throw new Error("Could not follow the website redirect.");
    return fetchSiteText(target);
  }
  if (!response.ok) throw new Error(`The website responded with status ${response.status}.`);
  const html = (await response.text()).slice(0, 500_000);
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const description = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ?? "";
  return `${title}\n${description}\n${htmlToText(html)}`.slice(0, 8000);
}
