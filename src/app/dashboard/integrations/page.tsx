import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { saveWebhook, testWebhook } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBusiness } from "@/lib/business";
import { getWebhookConfig, listDeliveries } from "@/lib/webhook";

export const instant = false;
export const metadata = { title: "Integrations | Growzen+" };

export default async function IntegrationsPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  const [config, deliveries] = await Promise.all([getWebhookConfig(business.id), listDeliveries(business.id)]);

  return (
    <>
      <h1 className="dash-title">Integrations</h1>
      <p className="dash-sub">Send content to your own site or automation tool the moment it&apos;s published.</p>

      <section className="panel">
        <div className="panel-head"><h2>Webhook (custom API)</h2></div>
        <ActionForm action={saveWebhook} submit="Save webhook" className="inline-form">
          <input type="text" name="url" defaultValue={config.webhook_url ?? ""} placeholder="https://yoursite.com/api/growzen" aria-label="Webhook URL" />
        </ActionForm>
        <p className="dash-sub">Leave empty and save to remove it. Only public https:// URLs are allowed.</p>

        {config.webhook_url && config.webhook_secret && (
          <>
            <p className="dash-sub">Signing secret (verify the <code>x-growzen-signature</code> header, an HMAC-SHA256 hex digest of the raw body prefixed with <code>sha256=</code>):</p>
            <code className="secret">{config.webhook_secret}</code>
            <ActionForm action={testWebhook} submit="Send test event" className="inline-form" />
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-head"><h2>Recent deliveries</h2></div>
        {deliveries.length === 0 ? <p className="dash-sub">No deliveries yet.</p> : (
          <ul className="audit">
            {deliveries.map((d) => (
              <li key={d.id}>
                <span className={`status ${d.error ? "status-rejected" : "status-published"}`}>{d.error ? "Failed" : "OK"}</span>
                <strong>{d.event} — {d.title}</strong>
                <small>{d.error ?? `HTTP ${d.status_code}`} · {new Date(d.created_at).toLocaleString("en-US", { timeZone: "UTC" })} UTC</small>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <div className="panel-head"><h2>Payload</h2></div>
        <pre className="payload">{`POST <your url>
{
  "event": "content.published",
  "id": "…", "kind": "blog", "title": "…", "body": "…",
  "url": "https://…/p/<id>",
  "business": { "name": "…", "website": "…" },
  "published_at": "ISO-8601"
}`}</pre>
      </section>
    </>
  );
}
