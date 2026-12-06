import ActionForm from "@/components/action-form";
import { analyzeWebsite, saveProfile } from "@/app/actions";
import { aiConfigured } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { getBusiness } from "@/lib/business";

export const metadata = { title: "Business profile | Growzen+" };

export const instant = false;

export default async function OnboardingPage({ searchParams }: PageProps<"/dashboard/onboarding">) {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  const params = await searchParams;

  return (
    <>
      <h1 className="dash-title">{business ? "Your business profile" : "Add your business"}</h1>
      <p className="dash-sub">Give us your website and we&apos;ll learn what you do in minutes.</p>
      {!aiConfigured() && <p className="notice">OPENAI_API_KEY isn&apos;t set, so profiles and content use basic placeholder output.</p>}

      <section className="panel">
        <ActionForm action={analyzeWebsite} submit={business ? "Re-scan website" : "Learn my business"} className="inline-form">
          <input type="text" name="website" placeholder="yourbusiness.com" defaultValue={business?.website} required aria-label="Website" />
        </ActionForm>
      </section>

      {business && (
        <section className="panel">
          <div className="panel-head"><h2>{params.review ? "Review what we found" : "Edit profile"}</h2></div>
          <ActionForm action={saveProfile} submit="Save & continue">
            <label>Business name<input type="text" name="name" defaultValue={business.name} required /></label>
            <label>Summary<textarea name="summary" rows={3} defaultValue={business.summary} /></label>
            <label>Services (comma separated)<textarea name="services" rows={2} defaultValue={business.services.join(", ")} /></label>
            <label>Locations served<textarea name="locations" rows={2} defaultValue={business.locations.join(", ")} /></label>
            <label>Audience<input type="text" name="audience" defaultValue={business.audience} /></label>
            <label>Brand voice<input type="text" name="tone" defaultValue={business.tone} /></label>
          </ActionForm>
        </section>
      )}
    </>
  );
}
