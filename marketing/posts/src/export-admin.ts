/**
 * Copies the rendered posts into the admin app as Instagram-ready JPGs, so the
 * admin Campaign page (admin.beer.krd/campaign) can show and download them.
 *
 *   pnpm --filter @beer/posts render        # PNGs in marketing/posts/out
 *   pnpm --filter @beer/posts export-admin  # JPGs in apps/admin/public/campaign/<id>
 */
import { copyFileSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CAMPAIGN, folderOf, posts, slideFiles } from "./posts";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../out");
const DEST = path.resolve(here, "../../../apps/admin/public/campaign", CAMPAIGN.id);

rmSync(DEST, { recursive: true, force: true });
let count = 0;
let bytes = 0;
for (const post of posts) {
  const dir = path.join(DEST, folderOf(post));
  mkdirSync(dir, { recursive: true });
  for (const name of slideFiles(post)) {
    const src = path.join(OUT, folderOf(post), `${name}.png`);
    if (!existsSync(src))
      throw new Error(`Missing ${src}. Run \`pnpm --filter @beer/posts render\` first.`);
    const info = await sharp(src)
      .jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" })
      .toFile(path.join(dir, `${name}.jpg`));
    bytes += info.size;
    count++;
  }
  if (post.video) {
    const src = path.join(OUT, folderOf(post), "reel.mp4");
    if (!existsSync(src))
      throw new Error(`Missing ${src}. Run pnpm --filter @beer/posts video first.`);
    copyFileSync(src, path.join(dir, "reel.mp4"));
    bytes += statSync(src).size;
    count++;
    const feed = path.join(OUT, folderOf(post), "reel-4x5.mp4");
    if (!existsSync(feed))
      throw new Error(`Missing ${feed}. Run pnpm --filter @beer/posts feed-version first.`);
    copyFileSync(feed, path.join(dir, "reel-4x5.mp4"));
    bytes += statSync(feed).size;
    count++;
  }
}
console.log(`✓ ${count} images (${(bytes / 1024 / 1024).toFixed(1)} MB) → ${DEST}`);
