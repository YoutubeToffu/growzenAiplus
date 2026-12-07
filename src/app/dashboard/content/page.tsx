import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { createContent, createImage, deleteContent, postSocial, removeImage, scheduleContent, setContentStatus, unscheduleContent, updateContent } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBusiness, listContent, publishDue, type ContentKind } from "@/lib/business";
import { connectedPlatforms, listSocialPosts, platformLabel, profileKeyFor } from "@/lib/social";

export const metadata = { title: "Content | Growzen+" };

const kindLabel: Record<ContentKind, string> = { blog: "Blog post", google_post: "Google listing update", social: "Social post" };

export const instant = false;

export default async function ContentPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  await publishDue(business.id);
  const items = await listContent(business.id);
  const connected = await connectedPlatforms(business.id, await profileKeyFor(business.id));
  const posts = await listSocialPosts(items.map((i) => i.id));

  return (
    <>
      <h1 className="dash-title">Content</h1>
      <p className="dash-sub">Nothing goes live without your approval. Publishing creates a public page on Growzen+ that you can share. Approved social and Google posts can be sent to your connected accounts (see Integrations).</p>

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
            {item.has_image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="content-image" src={`/api/content-image/${item.id}`} alt={`Generated image for ${item.title}`} width={320} height={320} />
            )}
            {item.kind !== "blog" && (
              <div className="schedule-row">
                <ActionForm action={createImage} submit={item.has_image ? "Regenerate image" : "Generate image"} className="inline-form">
                  <input type="hidden" name="id" value={item.id} />
                </ActionForm>
                {item.has_image && (
                  <form action={removeImage}>
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" className="ghost-btn">Remove image</button>
                  </form>
                )}
              </div>
            )}
            <details className="edit-box">
              <summary>Edit</summary>
              <form action={updateContent} className="lead-fields">
                <input type="hidden" name="id" value={item.id} />
                <label>Title<input type="text" name="title" defaultValue={item.title} required /></label>
                <label>Body<textarea name="body" rows={8} defaultValue={item.body} /></label>
                <button type="submit">Save changes</button>
              </form>
            </details>
            {item.status === "approved" && (
              <div className="schedule-row">
                {item.scheduled_for ? (
                  <form action={unscheduleContent}>
                    <input type="hidden" name="id" value={item.id} />
                    <span>Publishes {new Date(item.scheduled_for).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })} </span>
                    <button type="submit" className="ghost-btn">Unschedule</button>
                  </form>
                ) : (
                  <form action={scheduleContent}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="date" name="date" required aria-label="Publish date" />
                    <button type="submit" className="ghost-btn">Schedule</button>
                  </form>
                )}
              </div>
            )}
            {item.kind !== "blog" && (item.status === "approved" || item.status === "published") && (
              <div className="schedule-row">
                {connected.length === 0 ? (
                  <small>Connect a social account on the <Link href="/dashboard/integrations" className="text-link">Integrations</Link> page to post this.</small>
                ) : (
                  <form action={postSocial} className="inline-form">
                    <input type="hidden" name="id" value={item.id} />
                    {connected.map((p) => <label key={p}><input type="checkbox" name="platform" value={p} defaultChecked /> {platformLabel[p]}</label>)}
                    <button type="submit" className="ghost-btn">Post now</button>
                  </form>
                )}
                {(posts[item.id] ?? []).slice(0, 5).map((p) => (
                  <small key={p.id}>{platformLabel[p.platform]}: {p.status === "posted" ? "posted" : `failed (${p.error})`}</small>
                ))}
              </div>
            )}
            <form action={setContentStatus} className="item-actions">
              <input type="hidden" name="id" value={item.id} />
              {item.status === "draft" && <><button name="status" value="approved">Approve</button><button name="status" value="rejected" className="ghost">Reject</button></>}
              {item.status === "approved" && <><button name="status" value="published">Publish</button><button name="status" value="draft" className="ghost">Back to draft</button></>}
              {(item.status === "published" || item.status === "rejected") && <button name="status" value="draft" className="ghost">Reopen as draft</button>}
              {item.status === "published" && <Link href={`/p/${item.id}`} className="text-link" target="_blank">View live page ↗</Link>}
              <button formAction={deleteContent} className="ghost danger">Delete</button>
            </form>
          </article>
        ))}
      </section>
    </>
  );
}
