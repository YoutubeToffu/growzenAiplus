import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDatabase } from "@/lib/db";

export const instant = false;

type Published = { title: string; body: string; kind: string; created_at: string; name: string; website: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getPublished(id: string): Promise<Published | null> {
  if (!UUID.test(id)) return null;
  const db = getDatabase();
  const rows = await db`
    SELECT c.title, c.body, c.kind, c.created_at, b.name, b.website
    FROM content_items c JOIN businesses b ON b.id = c.business_id
    WHERE c.id = ${id} AND c.status = 'published'
  `;
  return (rows[0] as Published | undefined) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const item = await getPublished((await params).id);
  return item ? { title: `${item.title} | ${item.name}`, description: item.body.replace(/[#*_`>]/g, "").slice(0, 155) } : {};
}

export default async function PublishedPage({ params }: PageProps<"/p/[id]">) {
  const item = await getPublished((await params).id);
  if (!item) notFound();

  const blocks = item.body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  return (
    <main className="article">
      <p className="eyebrow">{item.name}</p>
      <h1>{item.title}</h1>
      {blocks.map((block, i) =>
        /^#{1,6}\s/.test(block)
          ? <h2 key={i}>{block.replace(/^#{1,6}\s+/, "")}</h2>
          : <p key={i}>{block.replace(/\*\*/g, "")}</p>,
      )}
      <footer>
        <a href={item.website} rel="noopener">Visit {item.name}</a>
        <span>Published with Growzen+</span>
      </footer>
    </main>
  );
}
