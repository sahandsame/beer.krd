import { contact, db } from "@beer/db";
import { buttonClasses } from "@beer/ui/components/button";
import { Input, Select } from "@beer/ui/components/form";
import {
  type ContactChannel,
  contactChannelLabels,
  contactChannels,
  leadStatuses,
} from "@beer/validators";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Plus } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageTitle, StatusBadge, Table } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { formatDay, startOfToday } from "./dates";

export const metadata = { title: "Contacted" };
const PAGE = 50;

type Params = { status?: string; channel?: string; q?: string; page?: string };

function filters(sp: Params) {
  const where: SQL[] = [];
  if (sp.status && (leadStatuses as readonly string[]).includes(sp.status))
    where.push(eq(contact.status, sp.status));
  if (sp.channel && (contactChannels as readonly string[]).includes(sp.channel))
    where.push(eq(contact.channel, sp.channel));
  const q = sp.q?.trim();
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    const cond = or(
      ilike(contact.name, like),
      ilike(contact.phone, like),
      ilike(contact.email, like),
      ilike(contact.handle, like),
      ilike(contact.business, like),
      ilike(contact.city, like),
      ilike(contact.details, like),
    );
    if (cond) where.push(cond);
  }
  return where.length ? and(...where) : undefined;
}

export default async function ContactedPage({ searchParams }: PageProps<"/contacted">) {
  await requireUser();
  const sp = (await searchParams) as Params;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = filters(sp);
  const [rows, [total]] = await Promise.all([
    db
      .select()
      .from(contact)
      .where(where)
      .orderBy(desc(contact.contactedAt), desc(contact.createdAt))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db.select({ n: count() }).from(contact).where(where),
  ]);
  const pages = Math.max(1, Math.ceil((total?.n ?? 0) / PAGE));
  const qs = (p: number) =>
    `?${new URLSearchParams({
      ...(sp.status ? { status: sp.status } : {}),
      ...(sp.channel ? { channel: sp.channel } : {}),
      ...(sp.q ? { q: sp.q } : {}),
      page: String(p),
    })}`;
  const today = startOfToday();
  const open = (s: string) => s !== "won" && s !== "lost";

  return (
    <>
      <PageTitle
        title="Contacted"
        description="People who reached out on Instagram, WhatsApp, by phone or in person."
        actions={
          <Link href="/contacted/new" className={buttonClasses({ size: "sm" })}>
            <Plus className="size-4" /> Add contact
          </Link>
        }
      />
      <form className="mb-6 flex flex-wrap gap-3" aria-label="Filter contacts">
        <Input
          name="q"
          defaultValue={sp.q}
          placeholder="Search name, phone, username, details…"
          className="max-w-sm"
          aria-label="Search contacts"
        />
        <Select
          name="channel"
          defaultValue={sp.channel ?? ""}
          className="w-44"
          aria-label="Channel"
        >
          <option value="">All channels</option>
          {contactChannels.map((ch) => (
            <option key={ch} value={ch}>
              {contactChannelLabels[ch]}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={sp.status ?? ""} className="w-44" aria-label="Status">
          <option value="">All statuses</option>
          {leadStatuses.map((s) => (
            <option key={s} value={s}>
              {s[0]?.toUpperCase() + s.slice(1)}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonClasses({ variant: "outline" })}>
          Filter
        </button>
      </form>
      {rows.length === 0 ? (
        <EmptyState>
          {where ? "No contacts match." : "No contacts yet. Add the first one with “Add contact”."}
        </EmptyState>
      ) : (
        <Table head={["Name", "Via", "Phone", "Reached out", "Follow up", "Status"]}>
          {rows.map((c) => {
            const due = c.followUpAt && open(c.status) && c.followUpAt <= today;
            return (
              <tr key={c.id} className="hover:bg-white/[0.03]">
                <td className="px-4 py-3">
                  <Link href={`/contacted/${c.id}`} className="font-medium hover:text-lime">
                    {c.name}
                  </Link>
                  {c.business && <span className="text-mist"> · {c.business}</span>}
                  {c.details && (
                    <p className="max-w-xs truncate text-xs text-mist" dir="auto">
                      {c.details}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  {contactChannelLabels[c.channel as ContactChannel] ?? c.channel}
                  {c.handle && (
                    <p className="max-w-[12rem] truncate font-mono text-xs text-mist" dir="ltr">
                      {c.handle}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs" dir="ltr">
                  {c.phone ?? "—"}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-mist">
                  {formatDay(c.contactedAt)}
                </td>
                <td
                  className={`px-4 py-3 whitespace-nowrap ${due ? "font-medium text-danger" : "text-mist"}`}
                >
                  {c.followUpAt ? formatDay(c.followUpAt) : "—"}
                  {due && " · due"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
              </tr>
            );
          })}
        </Table>
      )}
      {pages > 1 && (
        <nav className="mt-6 flex items-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && (
            <Link className="text-lime" href={qs(page - 1)}>
              ← Previous
            </Link>
          )}
          <span className="text-mist">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link className="text-lime" href={qs(page + 1)}>
              Next →
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
