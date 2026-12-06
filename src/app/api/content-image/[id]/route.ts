import { getUser } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_: Request, ctx: RouteContext<"/api/content-image/[id]">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return new Response("Not found", { status: 404 });

  const db = getDatabase();
  const rows = await db`
    SELECT c.image_data, c.status, b.user_id FROM content_items c JOIN businesses b ON b.id = c.business_id
    WHERE c.id = ${id} AND c.image_data IS NOT NULL
  `;
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });

  if (row.status !== "published") {
    const user = await getUser();
    if (!user || user.id !== row.user_id) return new Response("Not found", { status: 404 });
  }
  return new Response(Buffer.from(row.image_data as string, "base64"), {
    headers: { "content-type": "image/png", "cache-control": "private, max-age=300" },
  });
}
