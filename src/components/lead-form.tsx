"use client";

import { FormEvent, useState } from "react";

type FormState = {
  status: "idle" | "submitting" | "success" | "error";
  message: string;
};

export default function LeadForm() {
  const [formState, setFormState] = useState<FormState>({ status: "idle", message: "" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setFormState({ status: "submitting", message: "" });

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          website: formData.get("website"),
          email: formData.get("email"),
          consent: formData.get("consent") === "on",
        }),
      });
      const result: { message?: string } = await response.json();

      if (!response.ok) {
        setFormState({ status: "error", message: result.message ?? "We couldn’t save your request. Please try again." });
        return;
      }

      form.reset();
      setFormState({ status: "success", message: result.message ?? "Your request has been saved." });
    } catch {
      setFormState({ status: "error", message: "We couldn’t reach the server. Check your connection and try again." });
    }
  }

  return (
    <form className="lead-form" onSubmit={handleSubmit}>
      <div className="lead-fields">
        <label>
          <span className="sr-only">Business website</span>
          <input name="website" type="text" inputMode="url" placeholder="Business website (e.g. yourbusiness.com)" autoComplete="url" required />
        </label>
        <label>
          <span className="sr-only">Work email</span>
          <input name="email" type="email" placeholder="Work email" autoComplete="email" required />
        </label>
        <button type="submit" disabled={formState.status === "submitting"}>
          {formState.status === "submitting" ? "Joining…" : "Join early access"}
        </button>
      </div>
      <label className="consent-label"><input name="consent" type="checkbox" required /><span>I agree to receive early-access updates and a follow-up about my business.</span></label>
      <p className={`form-message${formState.status === "error" ? " form-error" : ""}${formState.status === "success" ? " form-success" : ""}`} role="status" aria-live="polite">{formState.message}</p>
    </form>
  );
}
