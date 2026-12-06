import Link from "next/link";
import { logout } from "@/app/actions";
import { requireUser } from "@/lib/auth";

export const instant = false;

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireUser();
  return (
    <div className="dash">
      <aside className="dash-side">
        <Link href="/" className="logo">Growzen<span className="logo-plus">+</span></Link>
        <nav aria-label="Dashboard">
          <Link href="/dashboard">Overview</Link>
          <Link href="/dashboard/onboarding">Business profile</Link>
          <Link href="/dashboard/content">Content</Link>
          <Link href="/dashboard/calendar">Calendar</Link>
          <Link href="/dashboard/seo">SEO</Link>
          <Link href="/dashboard/visibility">AI visibility</Link>
          <Link href="/dashboard/reviews">Reviews</Link>
          <Link href="/dashboard/integrations">Integrations</Link>
        </nav>
        <div className="dash-user">
          <small>{user.email}</small>
          <form action={logout}><button type="submit" className="text-link">Log out</button></form>
        </div>
      </aside>
      <main className="dash-main">{children}</main>
    </div>
  );
}
