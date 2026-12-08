import type { Contact } from "@beer/db";
import { Field, Input, Select, Textarea } from "@beer/ui/components/form";
import {
  budgetRanges,
  contactChannelLabels,
  contactChannels,
  leadStatuses,
} from "@beer/validators";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import type { ActionResult } from "@/lib/form";
import { toDayInput } from "./dates";

export const budgetLabels: Record<string, string> = {
  lt500: "Under $500",
  "500-2000": "$500 – $2,000",
  "2000-5000": "$2,000 – $5,000",
  gt5000: "Over $5,000",
  unsure: "Not sure yet",
};

const cap = (s: string) => s[0]?.toUpperCase() + s.slice(1);

export function ContactForm({
  contact: c,
  services,
  staff,
  action,
}: {
  contact?: Contact;
  services: { id: string; name: string }[];
  staff: { id: string; name: string }[];
  action: (p: ActionResult, f: FormData) => Promise<ActionResult>;
}) {
  return (
    <ActionForm action={action}>
      {/* React resets the form after an action; re-keying on save remounts the fields with the saved values. */}
      <div key={c?.updatedAt.toISOString() ?? "new"} className="contents">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="name" label="Name *">
            <Input
              id="name"
              name="name"
              required
              maxLength={200}
              defaultValue={c?.name}
              dir="auto"
            />
          </Field>
          <Field id="business" label="Business / company">
            <Input
              id="business"
              name="business"
              maxLength={200}
              defaultValue={c?.business ?? ""}
              dir="auto"
            />
          </Field>
          <Field id="channel" label="Contacted us via *">
            <Select id="channel" name="channel" defaultValue={c?.channel ?? "instagram"}>
              {contactChannels.map((ch) => (
                <option key={ch} value={ch}>
                  {contactChannelLabels[ch]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="handle" label="Username / profile link" hint="e.g. @cafe.erbil or a link">
            <Input
              id="handle"
              name="handle"
              maxLength={300}
              defaultValue={c?.handle ?? ""}
              dir="ltr"
            />
          </Field>
          <Field id="phone" label="Phone">
            <Input
              id="phone"
              name="phone"
              type="tel"
              maxLength={50}
              defaultValue={c?.phone ?? ""}
              dir="ltr"
            />
          </Field>
          <Field id="email" label="Email">
            <Input
              id="email"
              name="email"
              type="email"
              maxLength={200}
              defaultValue={c?.email ?? ""}
              dir="ltr"
            />
          </Field>
          <Field id="city" label="City">
            <Input id="city" name="city" maxLength={100} defaultValue={c?.city ?? ""} dir="auto" />
          </Field>
          <Field id="serviceId" label="Interested in">
            <Select id="serviceId" name="serviceId" defaultValue={c?.serviceId ?? ""}>
              <option value="">—</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="budget" label="Budget">
            <Select id="budget" name="budget" defaultValue={c?.budget ?? ""}>
              <option value="">—</option>
              {budgetRanges.map((b) => (
                <option key={b} value={b}>
                  {budgetLabels[b]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="status" label="Status">
            <Select id="status" name="status" defaultValue={c?.status ?? "new"}>
              {leadStatuses.map((s) => (
                <option key={s} value={s}>
                  {cap(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="contactedAt" label="Reached out on">
            <Input
              id="contactedAt"
              name="contactedAt"
              type="date"
              defaultValue={toDayInput(c?.contactedAt ?? new Date())}
            />
          </Field>
          <Field id="followUpAt" label="Follow up on" hint="Shows up as due in the list.">
            <Input
              id="followUpAt"
              name="followUpAt"
              type="date"
              defaultValue={toDayInput(c?.followUpAt)}
            />
          </Field>
          <Field id="assigneeId" label="Assigned to" className="sm:col-span-2">
            <Select id="assigneeId" name="assigneeId" defaultValue={c?.assigneeId ?? ""}>
              <option value="">Nobody</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field id="details" label="Details" hint="What they want, background, prices discussed…">
          <Textarea
            id="details"
            name="details"
            rows={6}
            maxLength={20000}
            defaultValue={c?.details ?? ""}
            dir="auto"
          />
        </Field>
        {!c && (
          <Field id="note" label="First note (optional)">
            <Textarea id="note" name="note" rows={3} maxLength={5000} dir="auto" />
          </Field>
        )}
      </div>
      <div>
        <SubmitButton>{c ? "Save changes" : "Add contact"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
