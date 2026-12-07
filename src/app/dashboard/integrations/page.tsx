import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { connectAyrshare, connectDemoAccount, disconnectSocial, saveWebhook, testWebhook } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBusiness } from "@/lib/business";
import { PLATFORMS, connectedPlatforms, directConfigured, platformLabel, profileKeyFor, socialMode } from "@/lib/social";
import { getWebhookConfig, listDeliveries } from "@/lib/webhook";

export const instant = false;
export const metadata = { title: "Integrations | Growzen+" };

export default async function IntegrationsPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  const [config, deliveries] = await Promise.all([getWebhookConfig(business.id), listDeliveries(business.id)]);
  const mode = socialMode();
  const connected = await connectedPlatforms(business.id, await profileKeyFor(business.id));

  return (
    <>
      <h1 className="dash-title">Integrations</h1>
      <p className="dash-sub">Send content to your own site, automation tool or social accounts the moment it&apos;s ready.</p>

      <section className="panel">
        <div className="panel-head"><h2>Social accounts</h2><span className="preview-badge">{mode === "ayrshare" ? "Ayrshare" : mode === "direct" ? "Direct" : "Demo"}</span></div>
        {mode === "demo" && <p className="dash-sub">Demo mode: connecting is simulated and nothing is posted to real accounts. Set <code>SOCIAL_PROVIDER</code> to <code>ayrshare</code> or <code>direct</code> to go live.</p>}
        {mode === "direct" && <p className="dash-sub">Direct mode: each platform needs your own developer app credentials on the server. OAuth connect and posting for each platform are still being added.</p>}
        {mode === "ayrshare" && (
          <>
            <p className="dash-sub">Accounts are connected and posted to through Ayrshare.</p>
            <ActionForm action={connectAyrshare} submit="Connect accounts" className="inline-form" />
          </>
        )}
        <ul className="audit">
          {PLATFORMS.map((platform) => {
            const isConnected = connected.includes(platform);
            return (
              <li key={platform}>
                <span className={`status ${isConnected ? "status-published" : "status-draft"}`}>{isConnected ? "Connected" : "Not connected"}</span>
                <strong>{platformLabel[platform]}</strong>
                {mode === "direct" && !isConnected && <small>{directConfigured(platform) ? "App credentials found" : "No app credentials configured"}</small>}
                {mode !== "ayrshare" && (
                  <form action={isConnected ? disconnectSocial : connectDemoAccount}>
                    <input type="hidden" name="platform" value={platform} />
                    {(isConnected || mode === "demo") && <button type="submit" className="ghost-btn">{isConnected ? "Disconnect" : "Connect (demo)"}</button>}
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>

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
