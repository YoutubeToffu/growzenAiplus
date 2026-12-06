import Link from "next/link";
import { redirect } from "next/navigation";
import { unscheduleContent } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBusiness, listContent, publishDue } from "@/lib/business";

export const instant = false;
export const metadata = { title: "Calendar | Growzen+" };

const DAYS = 28;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export default async function CalendarPage() {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  await publishDue(business.id);
  const items = await listContent(business.id);

  const byDay = new Map<string, typeof items>();
  for (const item of items) {
    if (!item.scheduled_for) continue;
    const key = dayKey(new Date(item.scheduled_for));
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }

  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const days = Array.from({ length: DAYS }, (_, i) => new Date(start.getTime() + i * 86_400_000));
  const queued = items.filter((i) => i.status === "approved" && !i.scheduled_for);

  return (
    <>
      <h1 className="dash-title">Content calendar</h1>
      <p className="dash-sub">Approved items publish automatically on their scheduled date (UTC). Schedule items from the <Link href="/dashboard/content" className="text-link">Content</Link> page.</p>

      <div className="calendar">
        {days.map((day) => {
          const entries = byDay.get(dayKey(day)) ?? [];
          return (
            <div className={`cal-day${entries.length ? " has" : ""}`} key={day.toISOString()}>
              <span className="cal-date">{day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}</span>
              {entries.map((e) => (
                <form action={unscheduleContent} key={e.id} className="cal-entry" title={e.title}>
                  <input type="hidden" name="id" value={e.id} />
                  <span>{e.title}</span>
                  {e.status === "approved" && <button type="submit" aria-label={`Unschedule ${e.title}`}>×</button>}
                </form>
              ))}
            </div>
          );
        })}
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Approved, not scheduled</h2></div>
        {queued.length === 0 ? <p className="dash-sub">Nothing waiting.</p> : <ul className="plain">{queued.map((q) => <li key={q.id}>{q.title}</li>)}</ul>}
      </section>
    </>
  );
}
