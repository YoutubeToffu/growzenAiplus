import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm from "@/components/action-form";
import { login } from "@/app/actions";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Log in | Growzen+" };

export const instant = false;

export default async function LoginPage() {
  if (await getUser()) redirect("/dashboard");
  return (
    <main className="auth-page">
      <div className="start-card auth-card">
        <Link href="/" className="logo">Growzen<span className="logo-plus">+</span></Link>
        <h1 className="auth-title">Welcome back</h1>
        <ActionForm action={login} submit="Log in">
          <input type="email" name="email" placeholder="Email" autoComplete="email" required aria-label="Email" />
          <input type="password" name="password" placeholder="Password" autoComplete="current-password" required aria-label="Password" />
        </ActionForm>
        <p className="auth-alt">New here? <Link href="/signup" className="text-link">Create an account</Link></p>
      </div>
    </main>
  );
}
