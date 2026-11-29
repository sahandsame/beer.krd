/**
 * Kurdish (Sorani) voiceover via ElevenLabs. Only the Eleven v4 models support Sorani,
 * with language_code "ckb". Clips are cached next to the video (text + voice + model hash),
 * so re-rendering doesn't spend credits again.
 *
 * Needs in the repo's .env (never commit it):
 *   ELEVENLABS_API_KEY=...
 *   ELEVENLABS_VOICE_ID=...   (optional; pick a voice in ElevenLabs → Voices)
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const VOICE_MODEL = process.env.ELEVENLABS_MODEL ?? "eleven_v4";
/** "Sara – Neutral Persian Female", used for the Reels when ELEVENLABS_VOICE_ID isn't set. */
export const DEFAULT_VOICE = "RBEKbcQ62sKk2tsmPsAU";

export function voiceConfig() {
  return {
    key: process.env.ELEVENLABS_API_KEY ?? "",
    voice: process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE,
    model: VOICE_MODEL,
  };
}

/** Generate (or reuse) an MP3 for one line. Returns true if it called the API. */
export async function speak(text: string, file: string): Promise<boolean> {
  const { key, voice, model } = voiceConfig();
  const sig = createHash("sha256").update(JSON.stringify({ text, voice, model })).digest("hex");
  const sigFile = `${file}.sig`;
  if (existsSync(file) && existsSync(sigFile) && readFileSync(sigFile, "utf8") === sig)
    return false;
  // Clips made in the ElevenLabs app (or via its MCP connector) are reused as-is without a key.
  if (!key && existsSync(file)) return false;
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set. Add it to the repo's .env file.");

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({
        text,
        model_id: model,
        language_code: "ckb",
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.25, speed: 1 },
      }),
    },
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`ElevenLabs ${res.status}: ${body.slice(0, 400)}`);
  }
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  writeFileSync(sigFile, sig);
  return true;
}
