import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { saveContact } from "../actions";
import { ContactForm } from "../contact-form";
import { contactFormOptions } from "../options";

export const metadata = { title: "Add contact" };

export default async function NewContactPage() {
  await requireUser();
  const options = await contactFormOptions();
  return (
    <>
      <Link href="/contacted" className="mb-4 inline-block text-sm text-mist hover:text-lime">
        ← Contacted
      </Link>
      <PageTitle
        title="Add contact"
        description="Someone who reached out on Instagram, WhatsApp, by phone…"
      />
      <div className="max-w-3xl">
        <ContactForm action={saveContact.bind(null, null)} {...options} />
      </div>
    </>
  );
}
