import { getDatabase } from "@/lib/db";

export type Business = {
  id: string;
  website: string;
  name: string;
  summary: string;
  services: string[];
  locations: string[];
  audience: string;
  tone: string;
};

export type ContentKind = "blog" | "google_post" | "social";
export type ContentStatus = "draft" | "approved" | "published" | "rejected";

export type ContentItem = {
  id: string;
  kind: ContentKind;
  title: string;
  body: string;
  status: ContentStatus;
  created_at: string;
};

export async function getBusiness(userId: string): Promise<Business | null> {
  const db = getDatabase();
  const rows = await db`
    SELECT id, website, name, summary, services, locations, audience, tone
    FROM businesses WHERE user_id = ${userId}
  `;
  return (rows[0] as Business | undefined) ?? null;
}

export async function listContent(businessId: string): Promise<ContentItem[]> {
  const db = getDatabase();
  const rows = await db`
    SELECT id, kind, title, body, status, created_at
    FROM content_items WHERE business_id = ${businessId}
    ORDER BY created_at DESC LIMIT 100
  `;
  return rows as ContentItem[];
}
