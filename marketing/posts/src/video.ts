/**
 * Renders the animated Reels to MP4 (H.264, 1080×1920, 30 fps, silent AAC track),
 * frame by frame in Chromium, so Kurdish text and timing are exact.
 *
 *   pnpm --filter @beer/posts video
 *
 * Output: marketing/posts/out/<post folder>/reel.mp4 (add a trending sound in Instagram).
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { chromium } from "@playwright/test";
import { folderOf, posts } from "./posts";
import * as reel01 from "./reels/reel-01";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../out");
const FPS = 30;

const reels = [{ n: 1, ...reel01 }];

async function render(n: number, html: string, duration: number) {
  const post = posts.find((p) => p.n === n);
  if (!post) throw new Error(`No post ${n}`);
  const dir = path.join(OUT, folderOf(post));
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "reel.mp4");

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const enc = spawn(ffmpeg.path, [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "image2pipe",
    "-framerate",
    String(FPS),
    "-i",
    "-",
    "-f",
    "lavfi",
    "-i",
    "anullsrc=r=44100:cl=stereo",
    "-shortest",
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "18",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    file,
  ]);
  let err = "";
  enc.stderr.on("data", (d) => (err += d));
  const done = new Promise<void>((res, rej) =>
    enc.on("close", (code) =>
      code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}: ${err}`)),
    ),
  );

  const frames = Math.round(duration * FPS);
  for (let i = 0; i < frames; i++) {
    await page.evaluate(
      (t) => (window as unknown as { renderAt: (t: number) => void }).renderAt(t),
      i / FPS,
    );
    const png = await page.screenshot({ type: "png" });
    if (!enc.stdin.write(png)) await new Promise((r) => enc.stdin.once("drain", r));
    if (i % FPS === 0) process.stdout.write(`\r  post ${n}: ${Math.round((i / frames) * 100)}%`);
  }
  enc.stdin.end();
  await done;
  await browser.close();
  console.log(`\r✓ post ${n}: ${frames} frames → ${file}`);
}

for (const r of reels) await render(r.n, r.reelHtml(), r.DURATION);
