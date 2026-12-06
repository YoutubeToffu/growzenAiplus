import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDatabase } from "@/lib/db";
import { siteUrl } from "@/lib/url";

export const instant = false;

type Published = { title: string; body: string; kind: string; created_at: string; business_id: string; has_image: boolean; name: string; website: string };
type Related = { id: string; title: string };
const plain = (value: string) => value.replace(/[#*_`>]/g, "").replace(/\s+/g, " ").trim();

async function getRelated(businessId: string, id: string): Promise<Related[]> {
  const db = getDatabase();
  const rows = await db`
    SELECT id, title FROM content_items
    WHERE business_id = ${businessId} AND status = 'published' AND id <> ${id}
    ORDER BY created_at DESC LIMIT 5
  `;
  return rows as Related[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getPublished(id: string): Promise<Published | null> {
  if (!UUID.test(id)) return null;
  const db = getDatabase();
  const rows = await db`
    SELECT c.title, c.body, c.kind, c.created_at, c.business_id, (c.image_data IS NOT NULL) AS has_image, b.name, b.website
    FROM content_items c JOIN businesses b ON b.id = c.business_id
    WHERE c.id = ${id} AND c.status = 'published'
  `;
  return (rows[0] as Published | undefined) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = await getPublished(id);
  if (!item) return {};
  const description = plain(item.body).slice(0, 155);
  return {
    title: `${item.title} | ${item.name}`,
    description,
    alternates: { canonical: `${siteUrl()}/p/${id}` },
    openGraph: { title: item.title, description, type: "article", url: `${siteUrl()}/p/${id}` },
  };
}

export default async function PublishedPage({ params }: PageProps<"/p/[id]">) {
  const { id } = await params;
  const item = await getPublished(id);
  if (!item) notFound();
  const related = await getRelated(item.business_id, id);

  const blocks = item.body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const org = { "@type": "Organization", name: item.name, url: item.website };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: item.title,
    description: plain(item.body).slice(0, 155),
    datePublished: new Date(item.created_at).toISOString(),
    mainEntityOfPage: `${siteUrl()}/p/${id}`,
    author: org,
    publisher: org,
  };

  return (
    <main className="article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="eyebrow">{item.name}</p>
      <h1>{item.title}</h1>
      {item.has_image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/content-image/${id}`} alt={item.title} width={640} height={640} style={{ maxWidth: "100%", height: "auto", borderRadius: 12 }} />
      )}
      {blocks.map((block, i) =>
        /^#{1,6}\s/.test(block)
          ? <h2 key={i}>{block.replace(/^#{1,6}\s+/, "")}</h2>
          : <p key={i}>{block.replace(/\*\*/g, "")}</p>,
      )}
      {related.length > 0 && (
        <nav className="related" aria-label="Related articles">
          <h2>More from {item.name}</h2>
          <ul>{related.map((r) => <li key={r.id}><Link href={`/p/${r.id}`}>{r.title}</Link></li>)}</ul>
        </nav>
      )}
      <footer>
        <a href={item.website} rel="noopener">Visit {item.name}</a>
        <span>Published with Growzen+</span>
      </footer>
    </main>
  );
}
