"use server";
import { campaignPost, db } from "@beer/db";
import { CAMPAIGN, posts } from "@beer/posts";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/session";

/** Mark a planned post as published on Instagram (or undo it). */
export async function setPosted(n: number, posted: boolean) {
  const user = await requireUser("editor");
  const post = posts.find((p) => p.n === n);
  if (!post) throw new Error("Unknown post");
  const values = { postedAt: posted ? new Date() : null, postedById: posted ? user.id : null };
  await db
    .insert(campaignPost)
    .values({ campaign: CAMPAIGN.id, n, ...values })
    .onConflictDoUpdate({ target: [campaignPost.campaign, campaignPost.n], set: values });
  await audit(
    user.id,
    "update",
    "campaign",
    `${CAMPAIGN.id}#${n}`,
    `${posted ? "Marked as posted" : "Unmarked"}: post ${n} (${post.date})`,
  );
  revalidatePath("/campaign");
}
