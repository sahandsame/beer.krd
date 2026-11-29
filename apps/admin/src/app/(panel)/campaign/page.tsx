import { campaignPost, db, lead, user as userTable } from "@beer/db";
import {
  CAMPAIGN,
  folderOf,
  fullCaption,
  isoDate,
  type Post,
  posts,
  slideFiles,
} from "@beer/posts";
import { Badge, type BadgeTone } from "@beer/ui/components/badge";
import { Card } from "@beer/ui/components/card";
import { count, eq, gte } from "drizzle-orm";
import { Download } from "lucide-react";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton } from "@/components/submit-button";
import { formatDate, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { setPosted } from "./actions";

export const metadata = { title: "Campaign" };

type Status = "posted" | "today" | "missed" | "upcoming";
const statusLabel: Record<Status, { label: string; tone: BadgeTone }> = {
  posted: { label: "Posted", tone: "lime" },
  today: { label: "Due today", tone: "warning" },
  missed: { label: "Missed", tone: "danger" },
  upcoming: { label: "Upcoming", tone: "neutral" },
};

/** Today's date in Erbil, as YYYY-MM-DD. */
const todayInErbil = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baghdad" }).format(new Date());
const imgSrc = (p: Post, name: string) => `/campaign/${CAMPAIGN.id}/${folderOf(p)}/${name}.jpg`;
const headline = (p: Post) => {
  const s = p.slides[0] as { title?: string; q?: string };
  return s.title ?? s.q ?? "";
};

function PostImages({ post, height }: { post: Post; height: string }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {slideFiles(post).map((name) => (
        <a
          key={name}
          href={imgSrc(post, name)}
          download={`${folderOf(post)}-${name}.jpg`}
          title="Download"
          className="group relative shrink-0"
        >
          {/* biome-ignore lint/performance/noImgElement: static campaign images */}
          <img
            src={imgSrc(post, name)}
            alt=""
            loading="lazy"
            className={`${height} w-auto rounded-lg border border-line`}
          />
          <span className="absolute end-2 bottom-2 grid size-8 place-items-center rounded-full bg-ink/80 text-lime opacity-0 transition-opacity group-hover:opacity-100">
            <Download className="size-4" />
          </span>
        </a>
      ))}
    </div>
  );
}

function PostDetail({
  post,
  status,
  postedBy,
  postedAt,
}: {
  post: Post;
  status: Status;
  postedBy?: string | null;
  postedAt?: Date | null;
}) {
  const caption = post.format === "Story" ? post.caption : fullCaption(post);
  return (
    <div className="flex flex-col gap-5">
      {post.video && (
        <div className="flex flex-wrap items-end gap-4">
          {/* biome-ignore lint/a11y/useMediaCaption: silent promo video, all text is on screen */}
          <video
            src={`/campaign/${CAMPAIGN.id}/${folderOf(post)}/reel.mp4`}
            controls
            preload="metadata"
            playsInline
            className="h-96 w-auto rounded-xl border border-line bg-black"
          />
          <a
            href={`/campaign/${CAMPAIGN.id}/${folderOf(post)}/reel.mp4`}
            download={`${folderOf(post)}-reel.mp4`}
            className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-ink"
          >
            <Download className="size-4" /> Download Reel (9:16)
          </a>
          <a
            href={`/campaign/${CAMPAIGN.id}/${folderOf(post)}/reel-4x5.mp4`}
            download={`${folderOf(post)}-feed-4x5.mp4`}
            className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-sm font-semibold text-paper hover:border-lime hover:text-lime"
          >
            <Download className="size-4" /> 4:5 version (feed post)
          </a>
          <p className="basis-full text-xs text-mist">
            The video is silent: add a trending sound in Instagram. Use the image below as the Reel
            cover.
          </p>
        </div>
      )}
      <PostImages post={post} height="h-72" />
      <p className="text-xs text-mist">
        Click an image to download it.{" "}
        {slideFiles(post).length > 1 ? "Upload them in this order as one carousel." : ""}
      </p>
      {post.note && (
        <p className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
          {post.note}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium text-mist">
            {post.format === "Story" ? "Story" : "Caption"}
          </h3>
          {post.format !== "Story" && <CopyButton text={caption} />}
        </div>
        <pre
          dir="auto"
          className="whitespace-pre-wrap rounded-xl bg-forest/70 p-4 font-[family-name:var(--font-arabic)] text-sm leading-7"
        >
          {caption}
        </pre>
      </div>
      {post.script && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-mist">
            Reel script (9:16, 15–20 s, trending sound)
          </h3>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface/80 text-xs uppercase tracking-wider text-mist">
                <tr>
                  <th className="px-3 py-2 text-start">Time</th>
                  <th className="px-3 py-2 text-start">What to show</th>
                  <th className="px-3 py-2 text-start">On-screen text</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {post.script.map((s) => (
                  <tr key={s.time}>
                    <td className="px-3 py-2 align-top font-mono text-xs whitespace-nowrap">
                      {s.time}
                    </td>
                    <td className="px-3 py-2 align-top">{s.visual}</td>
                    <td className="px-3 py-2 align-top">
                      <span
                        dir="rtl"
                        lang="ckb"
                        className="block font-[family-name:var(--font-arabic)]"
                      >
                        {s.text}
                      </span>
                      <span className="text-xs text-mist">{s.textEn}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <form
        action={setPosted.bind(null, post.n, status !== "posted")}
        className="flex flex-wrap items-center gap-3"
      >
        <SubmitButton variant={status === "posted" ? "ghost" : "primary"} size="sm">
          {status === "posted" ? "Undo “posted”" : "Mark as posted"}
        </SubmitButton>
        {status === "posted" && postedAt && (
          <span className="text-xs text-mist">
            Posted {formatDate(postedAt)}
            {postedBy ? ` by ${postedBy}` : ""}
          </span>
        )}
      </form>
    </div>
  );
}

export default async function CampaignPage() {
  await requireUser();
  const today = todayInErbil();
  const [rows, [leadCount]] = await Promise.all([
    db
      .select({ n: campaignPost.n, postedAt: campaignPost.postedAt, by: userTable.name })
      .from(campaignPost)
      .leftJoin(userTable, eq(userTable.id, campaignPost.postedById))
      .where(eq(campaignPost.campaign, CAMPAIGN.id)),
    db
      .select({ n: count() })
      .from(lead)
      .where(gte(lead.createdAt, new Date(`${CAMPAIGN.start}T00:00:00+03:00`))),
  ]);
  const done = new Map(rows.filter((r) => r.postedAt).map((r) => [r.n, r]));
  const statusOf = (p: Post): Status => {
    if (done.has(p.n)) return "posted";
    const d = isoDate(p);
    return d === today ? "today" : d < today ? "missed" : "upcoming";
  };

  const feed = posts.filter((p) => p.n > 0);
  const postedCount = feed.filter((p) => done.has(p.n)).length;
  const dueToday = posts.filter((p) => isoDate(p) === today);
  const next = posts.find((p) => isoDate(p) > today);
  const daysLeft = Math.max(0, Math.round((Date.parse(CAMPAIGN.end) - Date.parse(today)) / 864e5));
  const started = today >= CAMPAIGN.start;

  return (
    <>
      <PageTitle
        title="Campaign"
        description={
          <>
            {CAMPAIGN.title} · {CAMPAIGN.rhythm} · post at {CAMPAIGN.postTime} · {CAMPAIGN.budget}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Posted", value: `${postedCount}/${feed.length}` },
          {
            label: started ? "Days left" : "Starts",
            value: started ? String(daysLeft) : CAMPAIGN.start,
          },
          { label: "Leads since start", value: String(leadCount?.n ?? 0), href: "/leads" },
          { label: "Dates", value: CAMPAIGN.dates },
        ].map((s) => {
          const body = (
            <>
              <p className="text-sm text-mist">{s.label}</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-lime">{s.value}</p>
            </>
          );
          return s.href ? (
            <Link
              key={s.label}
              href={s.href}
              className="rounded-2xl border border-line bg-surface/70 p-5 hover:border-lime/50"
            >
              {body}
            </Link>
          ) : (
            <div key={s.label} className="rounded-2xl border border-line bg-surface/70 p-5">
              {body}
            </div>
          );
        })}
      </div>

      <section className="mt-8" aria-labelledby="today-heading">
        <h2 id="today-heading" className="mb-4 text-lg font-semibold">
          Today · {today}
        </h2>
        {dueToday.length > 0 ? (
          <div className="flex flex-col gap-6">
            {dueToday.map((p) => (
              <Card key={p.n} className="border-lime/50">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm text-lime">
                    #{String(p.n).padStart(2, "0")}
                  </span>
                  <Badge>{p.format}</Badge>
                  <Badge tone={statusLabel[statusOf(p)].tone}>
                    {statusLabel[statusOf(p)].label}
                  </Badge>
                  <span
                    dir="rtl"
                    lang="ckb"
                    className="font-[family-name:var(--font-arabic)] text-lg font-semibold"
                  >
                    {headline(p)}
                  </span>
                </div>
                <p className="mb-4 text-sm text-mist">{p.about}</p>
                <PostDetail
                  post={p}
                  status={statusOf(p)}
                  postedAt={done.get(p.n)?.postedAt}
                  postedBy={done.get(p.n)?.by}
                />
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <p className="text-mist">
              {next
                ? `Nothing to post today (rest day). Next: #${next.n} ${next.format} on ${next.date}.`
                : "The campaign has finished."}
            </p>
          </Card>
        )}
      </section>

      <section className="mt-10" aria-labelledby="all-heading">
        <h2 id="all-heading" className="mb-4 text-lg font-semibold">
          All posts
        </h2>
        <ul className="flex flex-col gap-3">
          {posts.map((p) => {
            const st = statusOf(p);
            return (
              <li key={p.n}>
                <details className="group rounded-2xl border border-line bg-surface/50 open:bg-surface/80">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 p-4">
                    <span className="w-14 font-mono text-sm text-lime">
                      {p.n ? `#${String(p.n).padStart(2, "0")}` : "Story"}
                    </span>
                    <span className="w-28 text-sm">{p.date.replace(" · Story only", "")}</span>
                    <Badge>{p.format}</Badge>
                    <Badge tone={statusLabel[st].tone}>{statusLabel[st].label}</Badge>
                    <span
                      dir="rtl"
                      lang="ckb"
                      className="min-w-0 flex-1 truncate text-end font-[family-name:var(--font-arabic)]"
                    >
                      {headline(p)}
                    </span>
                    {/* biome-ignore lint/performance/noImgElement: static campaign images */}
                    <img
                      src={imgSrc(p, slideFiles(p)[0]!)}
                      alt=""
                      loading="lazy"
                      className="h-12 w-auto rounded border border-line"
                    />
                  </summary>
                  <div className="border-t border-line p-5">
                    <p className="mb-4 text-sm text-mist">{p.about}</p>
                    <PostDetail
                      post={p}
                      status={st}
                      postedAt={done.get(p.n)?.postedAt}
                      postedBy={done.get(p.n)?.by}
                    />
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
