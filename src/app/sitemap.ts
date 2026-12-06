import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDatabase } from "@/lib/db";
import { siteUrl } from "@/lib/url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const db = getDatabase();
  const rows = await db`SELECT id, created_at FROM content_items WHERE status = 'published' ORDER BY created_at DESC LIMIT 5000`;
  const base = siteUrl();
  return [
    { url: base },
    ...rows.map((r) => ({ url: `${base}/p/${r.id}`, lastModified: new Date(r.created_at as string) })),
  ];
}
