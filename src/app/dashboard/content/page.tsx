import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { createContent, setContentStatus } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBusiness, listContent, type ContentKind } from "@/lib/business";

export const metadata = { title: "Content | Growzen+" };

const kindLabel: Record<ContentKind, string> = { blog: "Blog post", google_post: "Google listing update", social: "Social post" };

export const instant = false;

export default async function ContentPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  const items = await listContent(business.id);

  return (
    <>
      <h1 className="dash-title">Content</h1>
      <p className="dash-sub">Nothing goes live without your approval. Publishing integrations aren&apos;t connected yet, so &ldquo;published&rdquo; is tracked manually.</p>

      <section className="panel">
        <div className="panel-head"><h2>Generate a draft</h2></div>
        <ActionForm action={createContent} submit="Generate" className="inline-form">
          <select name="kind" defaultValue="blog" aria-label="Content type">
            {Object.entries(kindLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <input type="text" name="topic" placeholder="Topic (optional)" maxLength={200} aria-label="Topic" />
        </ActionForm>
      </section>

      <section className="queue">
        <h2>Approval queue</h2>
        {items.length === 0 && <p className="dash-sub">No content yet. Generate your first draft above.</p>}
        {items.map((item) => (
          <article className="panel content-item" key={item.id}>
            <div className="panel-head">
              <span className="preview-badge">{kindLabel[item.kind]}</span>
              <span className={`status status-${item.status}`}>{item.status}</span>
            </div>
            <h3>{item.title}</h3>
            <p className="content-body">{item.body}</p>
            <form action={setContentStatus} className="item-actions">
              <input type="hidden" name="id" value={item.id} />
              {item.status === "draft" && <><button name="status" value="approved">Approve</button><button name="status" value="rejected" className="ghost">Reject</button></>}
              {item.status === "approved" && <><button name="status" value="published">Mark published</button><button name="status" value="draft" className="ghost">Back to draft</button></>}
              {(item.status === "published" || item.status === "rejected") && <button name="status" value="draft" className="ghost">Reopen as draft</button>}
            </form>
          </article>
        ))}
      </section>
    </>
  );
}
