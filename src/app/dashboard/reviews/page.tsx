import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { deleteReviewReply, draftReviewReply } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBusiness, listReviewReplies } from "@/lib/business";

export const instant = false;
export const metadata = { title: "Reviews | Growzen+" };

export default async function ReviewsPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  const replies = await listReviewReplies(business.id);

  return (
    <>
      <h1 className="dash-title">Review replies</h1>
      <p className="dash-sub">Paste a customer review and get a reply in your brand voice. Copy it into Google, Yelp or Facebook yourself; automatic posting isn&apos;t connected yet.</p>

      <section className="panel">
        <div className="panel-head"><h2>Draft a reply</h2></div>
        <ActionForm action={draftReviewReply} submit="Draft reply" className="lead-fields">
          <label>Rating
            <select name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}
            </select>
          </label>
          <label>Customer review<textarea name="review" rows={4} maxLength={2000} required /></label>
        </ActionForm>
      </section>

      <section className="queue">
        <h2>Drafted replies</h2>
        {replies.length === 0 && <p className="dash-sub">No replies yet.</p>}
        {replies.map((r) => (
          <article className="panel content-item" key={r.id}>
            <div className="panel-head"><span className="preview-badge">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span></div>
            <p className="dash-sub">&ldquo;{r.review}&rdquo;</p>
            <p className="content-body">{r.reply}</p>
            <form action={deleteReviewReply} className="item-actions">
              <input type="hidden" name="id" value={r.id} />
              <button className="ghost danger">Delete</button>
            </form>
          </article>
        ))}
      </section>
    </>
  );
}
