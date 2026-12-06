import { getDatabase } from "@/lib/db";

type LeadPayload = {
  website?: unknown;
  email?: unknown;
  consent?: unknown;
};

function isLeadPayload(value: unknown): value is LeadPayload {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeWebsite(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length > 2048) return null;

  try {
    const website = new URL(value.trim().match(/^https?:\/\//i) ? value.trim() : `https://${value.trim()}`);
    if (!["http:", "https:"].includes(website.protocol) || !website.hostname.includes(".")) return null;
    return website.origin;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Please submit a valid request." }, { status: 400 });
  }

  if (!isLeadPayload(body)) {
    return Response.json({ message: "Please submit a valid request." }, { status: 400 });
  }

  const payload = body;
  const website = normalizeWebsite(payload.website);
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";

  if (!website) {
    return Response.json({ message: "Enter a valid website address, such as yourbusiness.com." }, { status: 400 });
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ message: "Enter a valid email address." }, { status: 400 });
  }

  if (payload.consent !== true) {
    return Response.json({ message: "Please agree to be contacted about your request." }, { status: 400 });
  }

  let database: ReturnType<typeof getDatabase>;

  try {
    database = getDatabase();
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("DATABASE_URL is not configured")) {
      return Response.json({ message: "Lead capture is not configured yet. Add DATABASE_URL and run the database schema to enable requests." }, { status: 503 });
    }
    throw error;
  }

  try {
    await database`
      INSERT INTO growth_leads (website, email, consent_at)
      VALUES (${website}, ${email}, NOW())
    `;
  } catch (error) {
    console.error("Could not save an early-access lead to Neon:", error);
    return Response.json({ message: "We couldn’t save your request right now. Please try again shortly." }, { status: 500 });
  }

  return Response.json({ message: "Your request has been saved. We’ll be in touch as early access opens." }, { status: 201 });
}
