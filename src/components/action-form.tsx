"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export default function ActionForm({
  action,
  submit,
  className = "lead-fields",
  children,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className={className}>
      {children}
      <button type="submit" disabled={pending}>{pending ? "Working…" : submit}</button>
      <p className="form-message form-error" role="alert">{state?.error}</p>
    </form>
  );
}
