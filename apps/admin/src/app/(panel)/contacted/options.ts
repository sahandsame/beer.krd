import { db, service, user } from "@beer/db";
import { pick } from "@beer/i18n";
import { asc, eq } from "drizzle-orm";

/** Services and active staff for the contact form's dropdowns. */
export async function contactFormOptions() {
  const [services, staff] = await Promise.all([
    db.select({ id: service.id, name: service.name }).from(service).orderBy(asc(service.sort)),
    db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(eq(user.active, true))
      .orderBy(asc(user.name)),
  ]);
  return { services: services.map((s) => ({ id: s.id, name: pick(s.name, "en") })), staff };
}
