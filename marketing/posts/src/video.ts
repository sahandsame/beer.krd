/**
 * Renders the animated Reels to MP4 (H.264 + AAC, 30 fps), frame by frame in Chromium, in two
 * native layouts from the same timeline: 9:16 (1080×1920) for Reels and 4:5 (1080×1350) for feed posts.
 * Soundtrack = Kurdish voiceover (ElevenLabs, cached) + original music + sound effects.
 * Scenes stretch automatically so each spoken line fits.
 *
 *   pnpm --filter @beer/posts video              # needs ELEVENLABS_API_KEY in .env
 *   pnpm --filter @beer/posts video --no-voice   # music + effects only
 *
 * Output: marketing/posts/out/<post folder>/reel.mp4 and reel-4x5.mp4
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { chromium } from "@playwright/test";
import { speak, voiceConfig } from "./audio/elevenlabs";
import * as S from "./audio/synth";
import { Timeline } from "./audio/timeline";
import { folderOf, posts } from "./posts";
import * as reel01 from "./reels/reel-01";
import { FORMATS, type Format } from "./reels/reel-01";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../out");
const FPS = 30;
const noVoice = process.argv.includes("--no-voice");

const reels = [{ n: 1, ...reel01 }];

/** Decode any audio file to 44.1 kHz stereo float samples. */
function decode(file: string): Promise<S.Stereo> {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpeg.path, [
      "-loglevel",
      "error",
      "-i",
      file,
      "-f",
      "f32le",
      "-ac",
      "2",
      "-ar",
      String(S.SR),
      "-",
    ]);
    const chunks: Buffer[] = [];
    let err = "";
    p.stdout.on("data", (d) => chunks.push(d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => {
      if (code !== 0) return reject(new Error(`decode failed: ${err}`));
      const buf = Buffer.concat(chunks);
      const n = buf.length / 8;
      const l = new Float32Array(n);
      const r = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        l[i] = buf.readFloatLE(i * 8);
        r[i] = buf.readFloatLE(i * 8 + 4);
      }
      resolve([l, r]);
    });
  });
}

/** H.264 + AAC encoder that reads PNG frames on stdin and muxes in the soundtrack. */
function encoder(audioFile: string, file: string) {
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
    "-i",
    audioFile,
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
    "192k",
    "-shortest",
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
  return { stdin: enc.stdin, done };
}

async function render(reel: (typeof reels)[number]) {
  const post = posts.find((p) => p.n === reel.n);
  if (!post) throw new Error(`No post ${reel.n}`);
  const dir = path.join(OUT, folderOf(post));
  const voiceDir = path.resolve(here, "../assets/voice", folderOf(post));
  mkdirSync(voiceDir, { recursive: true });

  // 1. Voiceover clips (cached).
  const clips: (S.Stereo | null)[] = [];
  if (noVoice) {
    reel.VOICE.forEach(() => clips.push(null));
  } else {
    const { voice, model } = voiceConfig();
    console.log(`  voice: ElevenLabs ${model}, voice ${voice}, Sorani (ckb)`);
    for (const [i, text] of reel.VOICE.entries()) {
      const file = path.join(voiceDir, `line-${i + 1}.mp3`);
      const called = await speak(text, file);
      clips.push(await decode(file));
      console.log(
        `  line ${i + 1}: ${called ? "generated" : "cached"} (${(clips[i]![0].length / S.SR).toFixed(2)} s)`,
      );
    }
  }

  // 2. Stretch scenes to fit their lines.
  const durations = reel.SCENES.map((s, i) => {
    const base = s.end - s.start;
    const clip = clips[i];
    if (!clip) return base;
    const lead = reel.VOICE_AT[i]! - s.start;
    const tail = i === reel.SCENES.length - 1 ? 1.2 : 0.45;
    return Math.max(base, lead + clip[0].length / S.SR + tail);
  });
  const tl = new Timeline(reel.SCENES, durations);
  console.log(
    `  length: ${tl.total.toFixed(1)} s (scenes ${durations.map((d) => d.toFixed(1)).join(" / ")})`,
  );

  // 3. Mix voice + music + effects.
  const voiceBus = S.silence(tl.total + 0.5);
  clips.forEach((c, i) => c && S.mix(voiceBus, c, tl.toReal(reel.VOICE_AT[i]!)));
  const { music, sfx } = reel.soundtrack(tl);
  if (!noVoice) S.duck(music, voiceBus, 0.6);
  const out = S.silence(tl.total + 0.2);
  S.mix(out, music, 0, noVoice ? 0.75 : 0.5);
  S.mix(out, sfx, 0, noVoice ? 0.9 : 0.7);
  S.mix(out, voiceBus, 0, 1.0);
  S.master(out, 0.92);
  const audioFile = path.join(dir, "soundtrack.wav");
  writeFileSync(audioFile, S.wav(out));

  // 4. Render both layouts frame by frame from the same timeline, each into its own encoder.
  const outputs: { format: Format; name: string }[] = [
    { format: "reel", name: "reel.mp4" },
    { format: "feed", name: "reel-4x5.mp4" },
  ];
  const browser = await chromium.launch();
  const jobs = await Promise.all(
    outputs.map(async ({ format, name }) => {
      const F = FORMATS[format];
      const page = await browser.newPage({ viewport: { width: F.w, height: F.h } });
      await page.setContent(reel.reelHtml(format), { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const file = path.join(dir, name);
      const enc = encoder(audioFile, file);
      return { page, file, ...enc };
    }),
  );
  const frames = Math.round(tl.total * FPS);
  for (let i = 0; i < frames; i++) {
    const t = tl.toAnim(i / FPS);
    await Promise.all(
      jobs.map(async (j) => {
        await j.page.evaluate(
          (t) => (window as unknown as { renderAt: (t: number) => void }).renderAt(t),
          t,
        );
        const png = await j.page.screenshot({ type: "png" });
        if (!j.stdin.write(png)) await new Promise((r) => j.stdin.once("drain", r));
      }),
    );
    if (i % FPS === 0)
      process.stdout.write(`\r  post ${reel.n}: ${Math.round((i / frames) * 100)}%`);
  }
  for (const j of jobs) j.stdin.end();
  await Promise.all(jobs.map((j) => j.done));
  await browser.close();
  for (const j of jobs)
    console.log(`\r✓ post ${reel.n}: ${frames} frames, ${tl.total.toFixed(1)} s → ${j.file}`);
}

for (const r of reels) await render(r);
