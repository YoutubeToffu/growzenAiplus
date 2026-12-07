"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSession, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { answerQuestion, buildProfile, generateContent, generateImage, generateKeywords, generateQuestions, generateReviewReply } from "@/lib/ai";
import { getBusiness, type ContentKind, type ContentStatus } from "@/lib/business";
import { getDatabase } from "@/lib/db";
import { fetchSiteText, normalizeWebsite } from "@/lib/site";
import * as ayrshare from "@/lib/social/ayrshare";
import { PLATFORMS, connectedPlatforms, profileKeyFor, publishToPlatforms, socialMode, type Platform, type PostInput } from "@/lib/social";
import { deliverPublished, sendTestWebhook, validateWebhookUrl } from "@/lib/webhook";

export type FormState = { error?: string } | undefined;

const str = (data: FormData, key: string) => (typeof data.get(key) === "string" ? (data.get(key) as string) : "");
const splitList = (value: string) => value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 12);

export async function signup(_: FormState, data: FormData): Promise<FormState> {
  const email = str(data, "email").trim().toLowerCase();
  const password = str(data, "password");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8 || password.length > 200) return { error: "Use a password of at least 8 characters." };

  const db = getDatabase();
  const rows = await db`
    INSERT INTO users (email, password_hash) VALUES (${email}, ${await hashPassword(password)})
    ON CONFLICT (email) DO NOTHING RETURNING id
  `;
  if (!rows[0]) return { error: "An account with that email already exists." };
  await createSession(rows[0].id as string);
  redirect("/dashboard/onboarding");
}

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const email = str(data, "email").trim().toLowerCase();
  const db = getDatabase();
  const rows = await db`SELECT id, password_hash FROM users WHERE email = ${email}`;
  const user = rows[0];
  if (!user || !(await verifyPassword(str(data, "password"), user.password_hash as string))) {
    return { error: "Incorrect email or password." };
  }
  await createSession(user.id as string);
  redirect("/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function analyzeWebsite(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const website = normalizeWebsite(str(data, "website"));
  if (!website) return { error: "Enter a valid website address, such as yourbusiness.com." };

  let profile;
  try {
    profile = await buildProfile(website, await fetchSiteText(website));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "We couldn't read that website." };
  }

  const db = getDatabase();
  await db`
    INSERT INTO businesses (user_id, website, name, summary, services, locations, audience, tone)
    VALUES (${user.id}, ${website}, ${profile.name}, ${profile.summary}, ${profile.services}, ${profile.locations}, ${profile.audience}, ${profile.tone})
    ON CONFLICT (user_id) DO UPDATE SET website = EXCLUDED.website, name = EXCLUDED.name, summary = EXCLUDED.summary,
      services = EXCLUDED.services, locations = EXCLUDED.locations, audience = EXCLUDED.audience, tone = EXCLUDED.tone, updated_at = NOW()
  `;
  redirect("/dashboard/onboarding?review=1");
}

export async function saveProfile(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = str(data, "name").trim().slice(0, 120);
  if (!name) return { error: "Business name is required." };

  const db = getDatabase();
  await db`
    UPDATE businesses SET name = ${name}, summary = ${str(data, "summary").trim().slice(0, 600)},
      services = ${splitList(str(data, "services"))}, locations = ${splitList(str(data, "locations"))},
      audience = ${str(data, "audience").trim().slice(0, 300)}, tone = ${str(data, "tone").trim().slice(0, 200)}, updated_at = NOW()
    WHERE user_id = ${user.id}
  `;
  redirect("/dashboard/content");
}

const KINDS: ContentKind[] = ["blog", "google_post", "social"];
const STATUSES: ContentStatus[] = ["draft", "approved", "published", "rejected"];

export async function createContent(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };
  const kind = str(data, "kind") as ContentKind;
  if (!KINDS.includes(kind)) return { error: "Choose a content type." };

  let draft;
  try {
    draft = await generateContent(business, kind, str(data, "topic").trim().slice(0, 200));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not generate content." };
  }

  const db = getDatabase();
  await db`INSERT INTO content_items (business_id, kind, title, body) VALUES (${business.id}, ${kind}, ${draft.title}, ${draft.body})`;
  revalidatePath("/dashboard/content");
  revalidatePath("/dashboard");
}

export async function updateContent(data: FormData) {
  const user = await requireUser();
  const title = str(data, "title").trim().slice(0, 200);
  if (!title) return;

  const db = getDatabase();
  await db`
    UPDATE content_items SET title = ${title}, body = ${str(data, "body").trim().slice(0, 8000)}
    WHERE id = ${str(data, "id")} AND business_id IN (SELECT id FROM businesses WHERE user_id = ${user.id})
  `;
  revalidatePath("/dashboard/content");
}

export async function deleteContent(data: FormData) {
  const user = await requireUser();
  const db = getDatabase();
  await db`
    DELETE FROM content_items
    WHERE id = ${str(data, "id")} AND business_id IN (SELECT id FROM businesses WHERE user_id = ${user.id})
  `;
  revalidatePath("/dashboard/content");
  revalidatePath("/dashboard");
}

export async function createImage(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };
  const db = getDatabase();
  const rows = await db`
    SELECT id, title, body FROM content_items WHERE id = ${str(data, "id")} AND business_id = ${business.id}
  `;
  const item = rows[0];
  if (!item) return { error: "Content not found." };
  try {
    const image = await generateImage(business, item.title as string, item.body as string);
    await db`UPDATE content_items SET image_data = ${image} WHERE id = ${item.id as string}`;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Image generation failed." };
  }
  revalidatePath("/dashboard/content");
}

export async function removeImage(data: FormData) {
  const user = await requireUser();
  const db = getDatabase();
  await db`
    UPDATE content_items SET image_data = NULL
    WHERE id = ${str(data, "id")} AND business_id IN (SELECT id FROM businesses WHERE user_id = ${user.id})
  `;
  revalidatePath("/dashboard/content");
}

export async function draftReviewReply(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };
  const review = str(data, "review").trim().slice(0, 2000);
  const rating = Math.min(5, Math.max(1, Number(str(data, "rating")) || 5));
  if (review.length < 3) return { error: "Paste the customer's review." };
  try {
    const reply = await generateReviewReply(business, review, rating);
    const db = getDatabase();
    await db`INSERT INTO review_replies (business_id, rating, review, reply) VALUES (${business.id}, ${rating}, ${review}, ${reply})`;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not draft a reply." };
  }
  revalidatePath("/dashboard/reviews");
}

export async function deleteReviewReply(data: FormData) {
  const user = await requireUser();
  const db = getDatabase();
  await db`
    DELETE FROM review_replies
    WHERE id = ${str(data, "id")} AND business_id IN (SELECT id FROM businesses WHERE user_id = ${user.id})
  `;
  revalidatePath("/dashboard/reviews");
}

export async function setContentStatus(data: FormData) {
  const user = await requireUser();
  const status = str(data, "status") as ContentStatus;
  if (!STATUSES.includes(status)) return;

  const db = getDatabase();
  await db`
    UPDATE content_items SET status = ${status}, scheduled_for = CASE WHEN ${status} = 'approved' THEN scheduled_for ELSE NULL END
    WHERE id = ${str(data, "id")} AND business_id IN (SELECT id FROM businesses WHERE user_id = ${user.id})
  `;
  if (status === "published") await deliverPublished([str(data, "id")]);
  revalidatePath("/dashboard/content");
  revalidatePath("/dashboard");
}

export async function saveWebhook(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };

  const raw = str(data, "url").trim();
  const db = getDatabase();
  if (!raw) {
    await db`UPDATE businesses SET webhook_url = NULL, webhook_secret = NULL WHERE id = ${business.id}`;
  } else {
    const url = validateWebhookUrl(raw);
    if (!url) return { error: "Enter a valid https:// URL." };
    const secret = `whsec_${crypto.randomUUID().replaceAll("-", "")}`;
    await db`
      UPDATE businesses SET webhook_url = ${url}, webhook_secret = COALESCE(webhook_secret, ${secret})
      WHERE id = ${business.id}
    `;
  }
  revalidatePath("/dashboard/integrations");
}

export async function testWebhook(): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };

  const db = getDatabase();
  const [row] = await db`SELECT webhook_url, webhook_secret FROM businesses WHERE id = ${business.id}`;
  if (!row?.webhook_url || !row.webhook_secret) return { error: "Save a webhook URL first." };

  const result = await sendTestWebhook(business.id, row.webhook_url as string, row.webhook_secret as string);
  revalidatePath("/dashboard/integrations");
  if (result.error) return { error: `Test failed: ${result.error}` };
}

export async function runVisibilityCheck(): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };

  let results: { question: string; answer: string; mentioned: boolean }[];
  try {
    const questions = await generateQuestions(business);
    const host = new URL(business.website).hostname.replace(/^www\./, "").toLowerCase();
    const name = business.name.toLowerCase();
    results = await Promise.all(
      questions.map(async (question) => {
        const answer = await answerQuestion(question);
        const lower = answer.toLowerCase();
        return { question, answer, mentioned: lower.includes(name) || lower.includes(host) };
      }),
    );
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not run the check." };
  }
  if (results.length === 0) return { error: "Could not build questions for this business. Add services to your profile and retry." };

  const db = getDatabase();
  const batchId = crypto.randomUUID();
  await Promise.all(
    results.map((r) => db`
      INSERT INTO visibility_checks (business_id, batch_id, question, answer, mentioned)
      VALUES (${business.id}, ${batchId}, ${r.question}, ${r.answer}, ${r.mentioned})
    `),
  );
  revalidatePath("/dashboard/visibility");
}

export async function generateKeywordIdeas(): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };

  let ideas;
  try {
    ideas = await generateKeywords(business);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not generate keywords." };
  }

  const db = getDatabase();
  await Promise.all(
    ideas.map((k) => db`
      INSERT INTO keyword_ideas (business_id, keyword, intent, rationale)
      VALUES (${business.id}, ${k.keyword}, ${k.intent}, ${k.rationale})
      ON CONFLICT (business_id, keyword) DO NOTHING
    `),
  );
  revalidatePath("/dashboard/seo");
}

export async function writeForKeyword(data: FormData) {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) redirect("/dashboard/onboarding");
  const keyword = str(data, "keyword").trim().slice(0, 120);
  if (!keyword) return;

  const draft = await generateContent(business, "blog", keyword);
  const db = getDatabase();
  await db`INSERT INTO content_items (business_id, kind, title, body) VALUES (${business.id}, 'blog', ${draft.title}, ${draft.body})`;
  redirect("/dashboard/content");
}

export async function scheduleContent(data: FormData) {
  const user = await requireUser();
  const date = str(data, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return;

  const db = getDatabase();
  await db`
    UPDATE content_items SET scheduled_for = ${`${date}T09:00:00Z`}
    WHERE id = ${str(data, "id")} AND status = 'approved'
      AND business_id IN (SELECT id FROM businesses WHERE user_id = ${user.id})
  `;
  revalidatePath("/dashboard/content");
  revalidatePath("/dashboard/calendar");
}

export async function unscheduleContent(data: FormData) {
  const user = await requireUser();
  const db = getDatabase();
  await db`
    UPDATE content_items SET scheduled_for = NULL
    WHERE id = ${str(data, "id")} AND business_id IN (SELECT id FROM businesses WHERE user_id = ${user.id})
  `;
  revalidatePath("/dashboard/content");
  revalidatePath("/dashboard/calendar");
}

const asPlatform = (value: string): Platform | null => (PLATFORMS as readonly string[]).includes(value) ? (value as Platform) : null;

export async function connectDemoAccount(data: FormData) {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  const platform = asPlatform(str(data, "platform"));
  if (!business || !platform || socialMode() === "ayrshare") return;
  const db = getDatabase();
  await db`
    INSERT INTO social_connections (business_id, platform, account_name)
    VALUES (${business.id}, ${platform}, ${`${business.name} (demo)`}) ON CONFLICT DO NOTHING
  `;
  revalidatePath("/dashboard/integrations");
}

export async function disconnectSocial(data: FormData) {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  const platform = asPlatform(str(data, "platform"));
  if (!business || !platform) return;
  const db = getDatabase();
  await db`DELETE FROM social_connections WHERE business_id = ${business.id} AND platform = ${platform}`;
  revalidatePath("/dashboard/integrations");
}

export async function connectAyrshare(): Promise<FormState> {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return { error: "Add your business first." };
  if (socialMode() !== "ayrshare") return { error: "Ayrshare mode is not enabled." };
  if (!ayrshare.multiProfile()) return { error: "Single-profile plan: connect accounts in your Ayrshare dashboard (set AYRSHARE_PRIVATE_KEY for per-customer connect links)." };

  let url: string;
  try {
    let profileKey = await profileKeyFor(business.id);
    if (!profileKey) {
      profileKey = await ayrshare.createProfile(business.name);
      const db = getDatabase();
      await db`UPDATE businesses SET ayrshare_profile_key = ${profileKey} WHERE id = ${business.id}`;
    }
    url = await ayrshare.connectUrl(profileKey, process.env.AYRSHARE_DOMAIN || "");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not start the connection." };
  }
  redirect(url);
}

export async function postSocial(data: FormData) {
  const user = await requireUser();
  const business = await getBusiness(user.id);
  if (!business) return;
  const platforms = data.getAll("platform").map(String).map(asPlatform).filter((p): p is Platform => p !== null);
  if (platforms.length === 0) return;

  const db = getDatabase();
  const rows = await db`
    SELECT id, kind, title, body, status, (image_data IS NOT NULL) AS has_image
    FROM content_items WHERE id = ${str(data, "id")} AND business_id = ${business.id} AND status IN ('approved', 'published') AND kind <> 'blog'
  `;
  const item = rows[0];
  if (!item) return;
  const connected = await connectedPlatforms(business.id, await profileKeyFor(business.id));
  await publishToPlatforms(
    { id: business.id, ayrshare_profile_key: await profileKeyFor(business.id) },
    item as unknown as PostInput,
    platforms.filter((p) => connected.includes(p)),
  );
  revalidatePath("/dashboard/content");
}
