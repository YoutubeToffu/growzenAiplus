import { getDatabase } from "@/lib/db";
import { deliverPublished } from "@/lib/webhook";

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
  scheduled_for: string | null;
  has_image: boolean;
};

export type VisibilityCheck = { id: string; batch_id: string; question: string; answer: string; mentioned: boolean; created_at: string };
export type Keyword = { id: string; keyword: string; intent: string; rationale: string };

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
    SELECT id, kind, title, body, status, created_at, scheduled_for, (image_data IS NOT NULL) AS has_image
    FROM content_items WHERE business_id = ${businessId}
    ORDER BY created_at DESC LIMIT 100
  `;
  return rows as ContentItem[];
}

export async function publishDue(businessId?: string): Promise<number> {
  const db = getDatabase();
  const rows = businessId
    ? await db`UPDATE content_items SET status = 'published' WHERE status = 'approved' AND scheduled_for <= NOW() AND business_id = ${businessId} RETURNING id`
    : await db`UPDATE content_items SET status = 'published' WHERE status = 'approved' AND scheduled_for <= NOW() RETURNING id`;
  await deliverPublished(rows.map((r) => r.id as string));
  return rows.length;
}

export async function listVisibility(businessId: string): Promise<VisibilityCheck[]> {
  const db = getDatabase();
  const rows = await db`
    SELECT id, batch_id, question, answer, mentioned, created_at
    FROM visibility_checks WHERE business_id = ${businessId}
    ORDER BY created_at DESC LIMIT 100
  `;
  return rows as VisibilityCheck[];
}

export async function listKeywords(businessId: string): Promise<Keyword[]> {
  const db = getDatabase();
  const rows = await db`
    SELECT id, keyword, intent, rationale FROM keyword_ideas
    WHERE business_id = ${businessId} ORDER BY created_at DESC, keyword
  `;
  return rows as Keyword[];
}

export type ReviewReply = { id: string; rating: number; review: string; reply: string; created_at: string };

export async function listReviewReplies(businessId: string): Promise<ReviewReply[]> {
  const db = getDatabase();
  const rows = await db`
    SELECT id, rating, review, reply, created_at FROM review_replies
    WHERE business_id = ${businessId} ORDER BY created_at DESC LIMIT 30
  `;
  return rows as ReviewReply[];
}
