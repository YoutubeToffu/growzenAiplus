import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { signup } from "@/app/actions";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Start free | Growzen+" };

export const instant = false;

export default async function SignupPage() {
  if (await getUser()) redirect("/dashboard");
  return (
    <main className="auth-page">
      <div className="start-card auth-card">
        <Link href="/" className="logo">Growzen<span className="logo-plus">+</span></Link>
        <h1 className="auth-title">Create your account</h1>
        <ActionForm action={signup} submit="Start free">
          <input type="email" name="email" placeholder="Work email" autoComplete="email" required aria-label="Email" />
          <input type="password" name="password" placeholder="Password (8+ characters)" autoComplete="new-password" minLength={8} required aria-label="Password" />
        </ActionForm>
        <p className="auth-alt">Already have an account? <Link href="/login" className="text-link">Log in</Link></p>
      </div>
    </main>
  );
}
