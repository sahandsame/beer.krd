import { hasRole } from "@beer/auth/roles";
import { contact, contactNote, db, user as userTable } from "@beer/db";
import { Card } from "@beer/ui/components/card";
import { Textarea } from "@beer/ui/components/form";
import { type ContactChannel, contactChannelLabels } from "@beer/validators";
import { asc, eq } from "drizzle-orm";
import { ExternalLink, Mail, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { formatDate, PageTitle, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { addContactNote, deleteContact, saveContact } from "../actions";
import { ContactForm } from "../contact-form";
import { formatDay } from "../dates";
import { contactFormOptions } from "../options";

const pill =
  "inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 hover:border-lime hover:text-lime";

/** Turn a handle like `@cafe.erbil` into a profile link for the channel, when we can. */
function profileUrl(channel: string, handle: string | null): string | null {
  if (!handle) return null;
  if (/^https?:\/\//i.test(handle)) return handle;
  const h = handle.replace(/^@/, "").trim();
  if (!/^[\w.-]+$/.test(h)) return null;
  if (channel === "instagram") return `https://instagram.com/${h}`;
  if (channel === "tiktok") return `https://www.tiktok.com/@${h}`;
  if (channel === "facebook") return `https://facebook.com/${h}`;
  return null;
}

export default async function ContactPage({ params }: PageProps<"/contacted/[id]">) {
  const me = await requireUser();
  const { id } = await params;
  const c = await db.query.contact.findFirst({ where: eq(contact.id, id) });
  if (!c) notFound();
  const [notes, options, creator] = await Promise.all([
    db
      .select({ note: contactNote, author: userTable.name })
      .from(contactNote)
      .leftJoin(userTable, eq(userTable.id, contactNote.authorId))
      .where(eq(contactNote.contactId, id))
      .orderBy(asc(contactNote.createdAt)),
    contactFormOptions(),
    c.createdById ? db.query.user.findFirst({ where: eq(userTable.id, c.createdById) }) : undefined,
  ]);
  const wa = c.phone?.replace(/[^\d]/g, "").replace(/^0/, "964");
  const profile = profileUrl(c.channel, c.handle);
  const channelLabel = contactChannelLabels[c.channel as ContactChannel] ?? c.channel;

  return (
    <>
      <Link href="/contacted" className="mb-4 inline-block text-sm text-mist hover:text-lime">
        ← All contacts
      </Link>
      <PageTitle
        title={c.name}
        description={
          <>
            {channelLabel} · reached out {formatDay(c.contactedAt)} ·{" "}
            <StatusBadge status={c.status} />
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <ContactForm contact={c} action={saveContact.bind(null, c.id)} {...options} />
        </Card>
        <div className="flex flex-col gap-6">
          {(c.phone || c.email || profile) && (
            <Card>
              <div className="flex flex-wrap gap-2 text-sm">
                {c.phone && (
                  <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className={pill}>
                    <Phone className="size-4" /> Call
                  </a>
                )}
                {wa && (
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className={pill}>
                    <MessageCircle className="size-4" /> WhatsApp
                  </a>
                )}
                {c.email && (
                  <a href={`mailto:${c.email}`} className={pill}>
                    <Mail className="size-4" /> Email
                  </a>
                )}
                {profile && (
                  <a href={profile} target="_blank" rel="noreferrer" className={pill}>
                    <ExternalLink className="size-4" /> {channelLabel} profile
                  </a>
                )}
              </div>
            </Card>
          )}
          <Card>
            <h2 className="mb-4 font-semibold">Notes</h2>
            {notes.length > 0 && (
              <ul className="mb-6 flex flex-col gap-4">
                {notes.map(({ note, author }) => (
                  <li key={note.id} className="rounded-xl bg-forest/60 p-4">
                    <p className="whitespace-pre-wrap text-sm" dir="auto">
                      {note.body}
                    </p>
                    <p className="mt-2 text-xs text-mist">
                      {author ?? "Deleted user"} · {formatDate(note.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <ActionForm action={addContactNote.bind(null, c.id)} resetOnSuccess>
              <Textarea
                name="body"
                rows={3}
                placeholder="Sent prices, they'll decide next week…"
                aria-label="New note"
                dir="auto"
              />
              <div>
                <SubmitButton size="sm">Add note</SubmitButton>
              </div>
            </ActionForm>
          </Card>
          <p className="text-xs text-mist">
            Added {formatDate(c.createdAt)}
            {creator ? ` by ${creator.name}` : ""} · last updated {formatDate(c.updatedAt)}
          </p>
          {hasRole(me.role, "admin") && (
            <form action={deleteContact.bind(null, c.id)}>
              <SubmitButton
                variant="danger"
                size="sm"
                confirm="Delete this contact and its notes permanently? This cannot be undone."
              >
                Delete contact
              </SubmitButton>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
