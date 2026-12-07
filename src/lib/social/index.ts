import { getDatabase } from "@/lib/db";
import { siteUrl } from "@/lib/url";
import * as ayrshare from "./ayrshare";

export const PLATFORMS = ["facebook", "instagram", "linkedin", "x", "google_business"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const platformLabel: Record<Platform, string> = {
  facebook: "Facebook Page",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  x: "X (Twitter)",
  google_business: "Google Business Profile",
};

export type SocialMode = "ayrshare" | "direct" | "demo";

// SOCIAL_PROVIDER picks the backend: ayrshare (one API key, hosted connect flow), direct (own platform apps), demo (simulated).
export function socialMode(): SocialMode {
  const configured = process.env.SOCIAL_PROVIDER?.toLowerCase();
  if (configured === "ayrshare" || configured === "direct" || configured === "demo") return configured;
  return process.env.AYRSHARE_API_KEY ? "ayrshare" : "demo";
}

export type PostInput = { id: string; kind: string; title: string; body: string; status: string; has_image: boolean };
export type PostResult = { platform: Platform; ok: boolean; url?: string; error?: string };

export async function connectedPlatforms(businessId: string, profileKey: string | null): Promise<Platform[]> {
  const mode = socialMode();
  if (mode === "ayrshare") return ayrshare.activeAccounts(profileKey).catch(() => []);
  const db = getDatabase();
  const rows = await db`SELECT platform FROM social_connections WHERE business_id = ${businessId}`;
  return rows.map((r) => r.platform as Platform).filter((p) => PLATFORMS.includes(p));
}

export function directConfigured(platform: Platform): boolean {
  const env = process.env;
  switch (platform) {
    case "facebook":
    case "instagram": return Boolean(env.META_APP_ID && env.META_APP_SECRET);
    case "linkedin": return Boolean(env.LINKEDIN_CLIENT_ID && env.LINKEDIN_CLIENT_SECRET);
    case "x": return Boolean(env.X_CLIENT_ID && env.X_CLIENT_SECRET);
    case "google_business": return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  }
}

export async function publishToPlatforms(
  business: { id: string; ayrshare_profile_key: string | null },
  item: PostInput,
  platforms: Platform[],
): Promise<PostResult[]> {
  const mode = socialMode();
  const text = item.kind === "social" ? item.body : `${item.title}\n\n${item.body}`;
  let results: PostResult[];

  if (mode === "ayrshare") {
    const imageUrl = item.has_image && item.status === "published" ? `${siteUrl()}/api/content-image/${item.id}` : undefined;
    results = await ayrshare.post(business.ayrshare_profile_key, text, platforms, imageUrl);
  } else if (mode === "demo") {
    results = platforms.map((platform) => ({ platform, ok: true, url: `${siteUrl()}/p/${item.id}` }));
  } else {
    results = platforms.map((platform) => ({
      platform,
      ok: false,
      error: directConfigured(platform)
        ? "Direct posting for this platform isn't implemented yet."
        : "Platform app credentials are not configured on the server.",
    }));
  }

  const db = getDatabase();
  await Promise.all(results.map((r) => db`
    INSERT INTO social_posts (content_id, platform, provider, status, external_url, error)
    VALUES (${item.id}, ${r.platform}, ${mode}, ${r.ok ? "posted" : "failed"}, ${r.url ?? null}, ${r.error ?? null})
  `));
  return results;
}

export type SocialPost = { id: string; platform: Platform; provider: string; status: string; external_url: string | null; error: string | null; created_at: string };

export async function listSocialPosts(contentIds: string[]): Promise<Record<string, SocialPost[]>> {
  if (contentIds.length === 0) return {};
  const db = getDatabase();
  const rows = await db`
    SELECT id, content_id, platform, provider, status, external_url, error, created_at
    FROM social_posts WHERE content_id = ANY(${contentIds}::uuid[]) ORDER BY created_at DESC
  `;
  const grouped: Record<string, SocialPost[]> = {};
  for (const row of rows) (grouped[row.content_id as string] ??= []).push(row as unknown as SocialPost);
  return grouped;
}

export async function profileKeyFor(businessId: string): Promise<string | null> {
  const db = getDatabase();
  const rows = await db`SELECT ayrshare_profile_key FROM businesses WHERE id = ${businessId}`;
  return (rows[0]?.ayrshare_profile_key as string | null | undefined) ?? null;
}
