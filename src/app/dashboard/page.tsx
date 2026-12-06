import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getBusiness, listContent, publishDue } from "@/lib/business";

export const metadata = { title: "Dashboard | Growzen+" };

const sample = [
  { label: "Search visibility", value: "+248%", note: "Last 6 months" },
  { label: "Website visitors", value: "+141%", note: "Last 6 months" },
  { label: "New customers", value: "+92%", note: "Last 6 months" },
];
const trend = [18, 24, 22, 35, 41, 38, 52, 60, 58, 74, 83, 96];

export const instant = false;

export default async function DashboardPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  await publishDue(business.id);
  const items = await listContent(business.id);
  const count = (status: string) => items.filter((i) => i.status === status).length;

  return (
    <>
      <h1 className="dash-title">{business.name}</h1>
      <p className="dash-sub">{business.website}</p>

      <div className="stat-grid">
        <div className="stat"><strong>{count("draft")}</strong><span>Awaiting review</span></div>
        <div className="stat"><strong>{count("approved")}</strong><span>Approved</span></div>
        <div className="stat"><strong>{count("published")}</strong><span>Published</span></div>
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Growth snapshot</h2><span className="preview-badge">Sample data</span></div>
        <div className="stat-grid">
          {sample.map((s) => <div className="stat" key={s.label}><strong>{s.value}</strong><span>{s.label}</span><small>{s.note}</small></div>)}
        </div>
        <div className="chart" role="img" aria-label="Illustrative growth chart">
          {trend.map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
        </div>
        <p className="section-footnote">Illustrative values. Search and analytics integrations aren&apos;t connected yet.</p>
      </section>

      <p><Link href="/dashboard/content" className="btn btn-small">Create content <span aria-hidden="true">→</span></Link></p>
    </>
  );
}
