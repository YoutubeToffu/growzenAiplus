import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { generateKeywordIdeas, writeForKeyword } from "@/app/actions";
import { aiConfigured } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { getBusiness, listKeywords } from "@/lib/business";
import { auditSite, type AuditCheck } from "@/lib/site";

export const instant = false;
export const metadata = { title: "SEO | Growzen+" };

export default async function SeoPage({ searchParams }: PageProps<"/dashboard/seo">) {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  const keywords = await listKeywords(business.id);
  const params = await searchParams;

  let audit: AuditCheck[] | null = null;
  let auditError = "";
  if (params.audit) {
    try {
      audit = await auditSite(business.website);
    } catch (error) {
      auditError = error instanceof Error ? error.message : "The audit failed.";
    }
  }

  return (
    <>
      <h1 className="dash-title">SEO</h1>
      <p className="dash-sub">Plan what to write and check the basics on {business.website}.</p>

      <section className="panel">
        <div className="panel-head">
          <h2>Website audit</h2>
          <Link href="/dashboard/seo?audit=1" className="text-link">{audit ? "Re-run" : "Run audit"} →</Link>
        </div>
        {auditError && <p className="form-message form-error">{auditError}</p>}
        {audit && (
          <ul className="audit">
            {audit.map((c) => (
              <li key={c.label}><span className={`status ${c.ok ? "status-published" : "status-rejected"}`}>{c.ok ? "Pass" : "Fix"}</span><strong>{c.label}</strong><small>{c.detail}</small></li>
            ))}
          </ul>
        )}
        {!audit && !auditError && <p className="dash-sub">Checks your homepage title, description, headings, images, schema markup and more.</p>}
      </section>

      <section className="panel">
        <div className="panel-head"><h2>Keyword plan</h2></div>
        {!aiConfigured() && <p className="notice">Set OPENAI_API_KEY to generate keyword ideas.</p>}
        <ActionForm action={generateKeywordIdeas} submit={keywords.length ? "Suggest more keywords" : "Suggest keywords"} className="inline-form" />
        {keywords.length > 0 && (
          <ul className="keywords">
            {keywords.map((k) => (
              <li key={k.id}>
                <div><strong>{k.keyword}</strong> <span className="preview-badge">{k.intent}</span><small>{k.rationale}</small></div>
                <form action={writeForKeyword}>
                  <input type="hidden" name="keyword" value={k.keyword} />
                  <button type="submit" className="ghost-btn">Write article</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
