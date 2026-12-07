import type { Platform, PostResult } from "./index";

const API = "https://api.ayrshare.com/api";

const TO_AYRSHARE: Record<Platform, string> = { facebook: "facebook", instagram: "instagram", linkedin: "linkedin", x: "twitter", google_business: "gmb" };
const FROM_AYRSHARE: Record<string, Platform> = { facebook: "facebook", instagram: "instagram", linkedin: "linkedin", twitter: "x", gmb: "google_business" };

export const multiProfile = () => Boolean(process.env.AYRSHARE_PRIVATE_KEY);

async function call(path: string, init: { method?: string; body?: unknown; profileKey?: string | null }) {
  const key = process.env.AYRSHARE_API_KEY;
  if (!key) throw new Error("Set AYRSHARE_API_KEY to use the Ayrshare provider.");
  const response = await fetch(`${API}${path}`, {
    method: init.method ?? "GET",
    signal: AbortSignal.timeout(30_000),
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      ...(init.profileKey ? { "Profile-Key": init.profileKey } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data?.message === "string" ? data.message : `Ayrshare request failed (${response.status}).`);
  return data;
}

export async function createProfile(title: string): Promise<string> {
  const data = await call("/profiles", { method: "POST", body: { title: title.slice(0, 80) } });
  if (typeof data.profileKey !== "string") throw new Error("Ayrshare did not return a profile key.");
  return data.profileKey;
}

export async function connectUrl(profileKey: string, domain: string): Promise<string> {
  const privateKey = (process.env.AYRSHARE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  const data = await call("/profiles/generateJWT", { method: "POST", body: { domain, privateKey, profileKey } });
  if (typeof data.url !== "string") throw new Error("Ayrshare did not return a connect link.");
  return data.url;
}

export async function activeAccounts(profileKey: string | null): Promise<Platform[]> {
  if (multiProfile() && !profileKey) return [];
  const data = await call("/user", { profileKey });
  const active: unknown = data.activeSocialAccounts;
  return Array.isArray(active) ? active.map((a) => FROM_AYRSHARE[String(a)]).filter(Boolean) : [];
}

export async function post(profileKey: string | null, text: string, platforms: Platform[], imageUrl?: string): Promise<PostResult[]> {
  try {
    const data = await call("/post", {
      method: "POST",
      profileKey,
      body: { post: text.slice(0, 3000), platforms: platforms.map((p) => TO_AYRSHARE[p]), ...(imageUrl ? { mediaUrls: [imageUrl] } : {}) },
    });
    const posts: { platform?: string; status?: string; postUrl?: string; message?: string }[] = Array.isArray(data.postIds) ? data.postIds : [];
    const errors: { platform?: string; message?: string }[] = Array.isArray(data.errors) ? data.errors : [];
    return platforms.map((platform) => {
      const name = TO_AYRSHARE[platform];
      const ok = posts.find((p) => p.platform === name);
      const bad = errors.find((e) => e.platform === name);
      if (ok && !bad) return { platform, ok: true, url: ok.postUrl };
      return { platform, ok: false, error: bad?.message ?? "Ayrshare did not confirm this post." };
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Posting failed.";
    return platforms.map((platform) => ({ platform, ok: false, error: message }));
  }
}
