/**
 * Instagram feed posts (and Meta Business Suite's "Create post") only accept 4:5 to 16:9.
 * The Reels are 9:16, so this makes a 1080×1350 (4:5) copy: the whole video, scaled to fit,
 * centred on the brand green — nothing is cropped. Audio is copied unchanged.
 *
 *   pnpm --filter @beer/posts feed-version   # for every post with `video: true`
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { folderOf, posts } from "./posts";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../out");

export function makeFeedVersion(reel: string): Promise<string> {
  const out = reel.replace(/reel\.mp4$/, "reel-4x5.mp4");
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpeg.path, [
      "-y",
      "-loglevel",
      "error",
      "-i",
      reel,
      "-vf",
      "scale=-2:1350:flags=lanczos,pad=1080:1350:(ow-iw)/2:0:color=0x06332E,setsar=1",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "copy",
      "-movflags",
      "+faststart",
      out,
    ]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) =>
      code === 0 ? resolve(out) : reject(new Error(`ffmpeg exited ${code}: ${err}`)),
    );
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const post of posts.filter((p) => p.video)) {
    const reel = path.join(OUT, folderOf(post), "reel.mp4");
    if (!existsSync(reel))
      throw new Error(`Missing ${reel}. Run pnpm --filter @beer/posts video first.`);
    console.log(`✓ post ${post.n}: ${await makeFeedVersion(reel)}`);
  }
}
