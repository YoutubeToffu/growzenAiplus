import { createHmac } from "node:crypto";
import { getDatabase } from "@/lib/db";
import { assertPublicHost } from "@/lib/site";
import { siteUrl } from "@/lib/url";

export type WebhookConfig = { webhook_url: string | null; webhook_secret: string | null };
export type Delivery = { id: string; event: string; title: string; status_code: number | null; error: string | null; created_at: string };

export function validateWebhookUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !url.hostname.includes(".") || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function send(businessId: string, url: string, secret: string, event: string, title: string, payload: unknown) {
  const body = JSON.stringify(payload);
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  let statusCode: number | null = null;
  let error: string | null = null;

  try {
    await assertPublicHost(new URL(url).hostname);
    const response = await fetch(url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(8_000),
      headers: { "content-type": "application/json", "x-growzen-event": event, "x-growzen-signature": `sha256=${signature}` },
      body,
    });
    statusCode = response.status;
    if (!response.ok) error = `Receiver responded with ${response.status}`;
  } catch (e) {
    error = e instanceof Error ? e.message : "Delivery failed";
  }

  const db = getDatabase();
  await db`INSERT INTO webhook_deliveries (business_id, event, title, status_code, error) VALUES (${businessId}, ${event}, ${title}, ${statusCode}, ${error})`;
  return { statusCode, error };
}

export async function sendTestWebhook(businessId: string, url: string, secret: string) {
  return send(businessId, url, secret, "ping", "Test event", { event: "ping", sent_at: new Date().toISOString() });
}

export async function deliverPublished(contentIds: string[]) {
  if (contentIds.length === 0) return;
  const db = getDatabase();
  const rows = await db`
    SELECT c.id, c.kind, c.title, c.body, c.created_at, b.id AS business_id, b.name, b.website, b.webhook_url, b.webhook_secret
    FROM content_items c JOIN businesses b ON b.id = c.business_id
    WHERE c.id = ANY(${contentIds}::uuid[]) AND c.status = 'published' AND b.webhook_url IS NOT NULL AND b.webhook_secret IS NOT NULL
  `;

  await Promise.all(rows.map((r) =>
    send(r.business_id as string, r.webhook_url as string, r.webhook_secret as string, "content.published", r.title as string, {
      event: "content.published",
      id: r.id,
      kind: r.kind,
      title: r.title,
      body: r.body,
      url: `${siteUrl()}/p/${r.id}`,
      business: { name: r.name, website: r.website },
      published_at: new Date().toISOString(),
    }),
  ));
}

export async function getWebhookConfig(businessId: string): Promise<WebhookConfig> {
  const db = getDatabase();
  const rows = await db`SELECT webhook_url, webhook_secret FROM businesses WHERE id = ${businessId}`;
  return rows[0] as WebhookConfig;
}

export async function listDeliveries(businessId: string): Promise<Delivery[]> {
  const db = getDatabase();
  const rows = await db`
    SELECT id, event, title, status_code, error, created_at FROM webhook_deliveries
    WHERE business_id = ${businessId} ORDER BY created_at DESC LIMIT 15
  `;
  return rows as Delivery[];
}
