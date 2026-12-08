"use server";
import { contact, contactNote, db } from "@beer/db";
import { budgetRanges, contactChannels, leadStatuses } from "@beer/validators";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { type ActionResult, str } from "@/lib/form";
import { requireUser } from "@/lib/session";
import { parseDay, startOfToday } from "./dates";

const oneOf = (list: readonly string[], v: string) => list.includes(v);

function readContact(form: FormData) {
  const fieldErrors: Record<string, string> = {};
  const opt = (key: string, max: number) => {
    const v = str(form, key);
    if (v.length > max) fieldErrors[key] = `Keep it under ${max} characters.`;
    return v || null;
  };

  const name = str(form, "name");
  if (!name) fieldErrors.name = "Name is required.";
  else if (name.length > 200) fieldErrors.name = "Keep it under 200 characters.";

  const channel = str(form, "channel");
  if (!oneOf(contactChannels, channel)) fieldErrors.channel = "Pick where they contacted you.";

  const status = str(form, "status") || "new";
  if (!oneOf(leadStatuses, status)) fieldErrors.status = "Unknown status.";

  const budget = str(form, "budget") || null;
  if (budget && !oneOf(budgetRanges, budget)) fieldErrors.budget = "Unknown budget.";

  const email = opt("email", 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    fieldErrors.email = "That doesn't look like an email.";

  const details = str(form, "details");
  if (details.length > 20000) fieldErrors.details = "Details are too long.";

  const contactedAtRaw = str(form, "contactedAt");
  const contactedAt = contactedAtRaw ? parseDay(contactedAtRaw) : startOfToday();
  if (!contactedAt) fieldErrors.contactedAt = "Invalid date.";
  const followUpRaw = str(form, "followUpAt");
  const followUpAt = followUpRaw ? parseDay(followUpRaw) : null;
  if (followUpRaw && !followUpAt) fieldErrors.followUpAt = "Invalid date.";

  const values = {
    name,
    channel,
    status,
    budget,
    email,
    details,
    phone: opt("phone", 50),
    handle: opt("handle", 300),
    business: opt("business", 200),
    city: opt("city", 100),
    serviceId: str(form, "serviceId") || null,
    assigneeId: str(form, "assigneeId") || null,
    contactedAt: contactedAt ?? new Date(),
    followUpAt,
  };
  return { values, fieldErrors };
}

export async function saveContact(
  id: string | null,
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const { values, fieldErrors } = readContact(form);
  if (Object.keys(fieldErrors).length)
    return { error: "Please fix the highlighted fields.", fieldErrors };

  if (id) {
    const before = await db.query.contact.findFirst({ where: eq(contact.id, id) });
    if (!before) return { error: "Contact not found." };
    await db.update(contact).set(values).where(eq(contact.id, id));
    await audit(
      user.id,
      before.status !== values.status ? "status" : "update",
      "contact",
      id,
      before.status !== values.status
        ? `${values.name}: ${before.status} → ${values.status}`
        : `Updated contact ${values.name}`,
    );
    revalidatePath("/contacted", "layout");
    return { ok: true, message: "Saved." };
  }

  const [row] = await db
    .insert(contact)
    .values({ ...values, createdById: user.id })
    .returning({ id: contact.id });
  if (!row) return { error: "Could not save the contact." };
  const firstNote = str(form, "note");
  if (firstNote)
    await db
      .insert(contactNote)
      .values({ contactId: row.id, authorId: user.id, body: firstNote.slice(0, 5000) });
  await audit(user.id, "create", "contact", row.id, `Added contact ${values.name}`);
  revalidatePath("/contacted", "layout");
  redirect(`/contacted/${row.id}`);
}

export async function addContactNote(
  id: string,
  _prev: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const body = str(form, "body");
  if (!body) return { error: "Write something first." };
  if (body.length > 5000) return { error: "Note is too long." };
  await db.insert(contactNote).values({ contactId: id, authorId: user.id, body });
  revalidatePath(`/contacted/${id}`);
  return { ok: true, message: "Note added." };
}

export async function deleteContact(id: string) {
  const user = await requireUser("admin");
  const [row] = await db.delete(contact).where(eq(contact.id, id)).returning();
  if (row) await audit(user.id, "delete", "contact", id, `Deleted contact ${row.name}`);
  revalidatePath("/contacted", "layout");
  redirect("/contacted");
}
