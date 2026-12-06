import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { runVisibilityCheck } from "@/app/actions";
import { aiConfigured } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { getBusiness, listVisibility } from "@/lib/business";

export const instant = false;
export const metadata = { title: "AI visibility | Growzen+" };

export default async function VisibilityPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  const checks = await listVisibility(business.id);

  const batches = new Map<string, typeof checks>();
  for (const check of checks) batches.set(check.batch_id, [...(batches.get(check.batch_id) ?? []), check]);
  const runs = [...batches.values()];

  return (
    <>
      <h1 className="dash-title">AI visibility</h1>
      <p className="dash-sub">
        We ask an AI assistant the questions your customers might ask, then check whether it names {business.name}. Answers come from the model&apos;s own knowledge, not live web search, so treat this as a directional signal.
      </p>
      {!aiConfigured() && <p className="notice">Set OPENAI_API_KEY to run visibility checks.</p>}

      <section className="panel">
        <ActionForm action={runVisibilityCheck} submit="Run a new check" className="inline-form" />
      </section>

      {runs.length === 0 && <p className="dash-sub">No checks yet.</p>}
      {runs.map((run) => {
        const hits = run.filter((r) => r.mentioned).length;
        return (
          <section className="panel" key={run[0].batch_id}>
            <div className="panel-head">
              <h2>{hits} of {run.length} answers mention you</h2>
              <span className="preview-badge">{new Date(run[0].created_at).toLocaleString("en-US", { timeZone: "UTC" })} UTC</span>
            </div>
            {run.map((r) => (
              <details className="check" key={r.id}>
                <summary><span className={`status ${r.mentioned ? "status-published" : "status-rejected"}`}>{r.mentioned ? "Mentioned" : "Not mentioned"}</span> {r.question}</summary>
                <p className="content-body">{r.answer}</p>
              </details>
            ))}
          </section>
        );
      })}
    </>
  );
}
