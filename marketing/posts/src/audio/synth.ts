/**
 * Tiny offline synthesizer for Reel soundtracks: original music + sound effects,
 * rendered to stereo Float32 buffers and written as 16-bit WAV. Deterministic (seeded noise).
 */
export const SR = 44100;

export type Stereo = [Float32Array, Float32Array];

export function silence(seconds: number): Stereo {
  const n = Math.ceil(seconds * SR);
  return [new Float32Array(n), new Float32Array(n)];
}

/** Seeded PRNG so renders are reproducible. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const noise = rng(7);
const n2 = () => noise() * 2 - 1;

/** Add a mono generator at time `at` (seconds), panned (-1 left … 1 right). */
export function add(
  buf: Stereo,
  at: number,
  seconds: number,
  gen: (t: number, i: number) => number,
  gain = 1,
  pan = 0,
) {
  const start = Math.round(at * SR);
  const len = Math.round(seconds * SR);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const j = start + i;
    if (j < 0 || j >= buf[0].length) continue;
    const v = gen(i / SR, i);
    buf[0][j]! += v * gl;
    buf[1][j]! += v * gr;
  }
}

/** Mix `src` into `dst` starting at `at` seconds. */
export function mix(dst: Stereo, src: Stereo, at = 0, gain = 1) {
  const start = Math.round(at * SR);
  for (const c of [0, 1] as const) {
    const s = src[c];
    const d = dst[c];
    for (let i = 0; i < s.length; i++) {
      const j = start + i;
      if (j >= 0 && j < d.length) d[j]! += s[i]! * gain;
    }
  }
}

const env = (t: number, attack: number, decay: number) =>
  t < attack ? t / attack : Math.exp(-(t - attack) / decay);
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// ── Instruments ──────────────────────────────────────────────

export function kick(buf: Stereo, at: number, gain = 0.9) {
  let ph = 0;
  add(
    buf,
    at,
    0.45,
    (t) => {
      ph += (2 * Math.PI * (45 + 90 * Math.exp(-t * 28))) / SR;
      return Math.sin(ph) * Math.exp(-t * 7);
    },
    gain,
  );
}

export function snare(buf: Stereo, at: number, gain = 0.35) {
  add(
    buf,
    at,
    0.25,
    (t) => (n2() * 0.8 + Math.sin(2 * Math.PI * 185 * t) * 0.5) * Math.exp(-t * 18),
    gain,
  );
}

export function hat(buf: Stereo, at: number, gain = 0.12, pan = 0.3) {
  let prev = 0;
  add(
    buf,
    at,
    0.08,
    (t) => {
      const x = n2();
      const hp = x - prev;
      prev = x;
      return hp * Math.exp(-t * 70);
    },
    gain,
    pan,
  );
}

/** Warm pad: detuned harmonics, slow attack, left/right detune for width. */
export function pad(buf: Stereo, at: number, seconds: number, midis: number[], gain = 0.06) {
  for (const [k, m] of midis.entries()) {
    for (const [side, det] of [
      [-0.6, 0.997],
      [0.6, 1.003],
    ] as const) {
      const f = hz(m) * det;
      add(
        buf,
        at,
        seconds + 0.6,
        (t) => {
          const a = Math.min(1, t / 0.35) * (t > seconds ? Math.exp(-(t - seconds) / 0.25) : 1);
          const w = 2 * Math.PI * f * t;
          return a * (Math.sin(w) + 0.35 * Math.sin(2 * w) + 0.12 * Math.sin(3 * w));
        },
        (gain / midis.length) * (k === 0 ? 1.2 : 1),
        side,
      );
    }
  }
}

export function bass(buf: Stereo, at: number, seconds: number, midi: number, gain = 0.22) {
  const f = hz(midi);
  add(
    buf,
    at,
    seconds,
    (t) => {
      const w = 2 * Math.PI * f * t;
      return Math.tanh(1.6 * (Math.sin(w) + 0.25 * Math.sin(2 * w))) * env(t, 0.01, 0.35);
    },
    gain,
  );
}

export function pluck(buf: Stereo, at: number, midi: number, gain = 0.07, pan = 0) {
  const f = hz(midi);
  add(
    buf,
    at,
    0.6,
    (t) => {
      const w = 2 * Math.PI * f * t;
      return (Math.sin(w) + 0.4 * Math.sin(2 * w) * Math.exp(-t * 12)) * Math.exp(-t * 6);
    },
    gain,
    pan,
  );
}

// ── Sound effects ────────────────────────────────────────────

export function click(buf: Stereo, at: number, gain = 0.18) {
  let prev = 0;
  add(
    buf,
    at,
    0.035,
    (t) => {
      const x = n2();
      const hp = x - prev;
      prev = x;
      return (hp * 0.6 + Math.sin(2 * Math.PI * 2100 * t) * 0.4) * Math.exp(-t * 160);
    },
    gain,
    (noise() - 0.5) * 0.4,
  );
}

export function whoosh(buf: Stereo, at: number, seconds = 0.5, gain = 0.22, up = true) {
  let y = 0;
  add(
    buf,
    at,
    seconds,
    (t) => {
      const p = t / seconds;
      const a = Math.sin(Math.PI * p) ** 2;
      const cut = up ? 0.02 + 0.5 * p : 0.52 - 0.5 * p;
      y += cut * (n2() - y);
      return y * a * 2.2;
    },
    gain,
  );
}

export function pop(buf: Stereo, at: number, gain = 0.2, pitch = 1) {
  add(
    buf,
    at,
    0.12,
    (t) => Math.sin(2 * Math.PI * (520 + 900 * t * 8) * pitch * t) * Math.exp(-t * 40),
    gain,
  );
}

export function ping(buf: Stereo, at: number, gain = 0.16, midi = 88) {
  add(
    buf,
    at,
    0.6,
    (t) => {
      const w = 2 * Math.PI * hz(midi) * t;
      return (Math.sin(w) + 0.5 * Math.sin(1.5 * w)) * Math.exp(-t * 9);
    },
    gain,
    0.15,
  );
}

export function buzz(buf: Stereo, at: number, gain = 0.12) {
  add(
    buf,
    at,
    0.32,
    (t) => {
      const sq =
        Math.sign(Math.sin(2 * Math.PI * 140 * t)) * 0.6 + Math.sin(2 * Math.PI * 147 * t) * 0.4;
      return sq * (t < 0.14 || t > 0.18 ? 1 : 0.2) * Math.exp(-t * 4);
    },
    gain,
  );
}

export function impact(buf: Stereo, at: number, gain = 0.5) {
  kick(buf, at, gain);
  add(buf, at, 1.2, (t) => n2() * Math.exp(-t * 5) * 0.25, gain * 0.5);
}

export function chime(buf: Stereo, at: number, midis = [72, 76, 79, 84], gain = 0.12) {
  midis.forEach((m, i) => ping(buf, at + i * 0.09, gain, m));
}

export function riser(buf: Stereo, at: number, seconds: number, gain = 0.12) {
  let y = 0;
  add(
    buf,
    at,
    seconds,
    (t) => {
      const p = t / seconds;
      y += (0.01 + 0.4 * p * p) * (n2() - y);
      return y * p * p * 2;
    },
    gain,
  );
}

// ── Mastering and output ─────────────────────────────────────

/** Soft-clip and normalize to the given peak. */
export function master(buf: Stereo, peak = 0.9) {
  let max = 0;
  for (const ch of buf)
    for (let i = 0; i < ch.length; i++) {
      ch[i] = Math.tanh(ch[i]! * 1.1);
      max = Math.max(max, Math.abs(ch[i]!));
    }
  const g = max > 0 ? peak / max : 1;
  for (const ch of buf) for (let i = 0; i < ch.length; i++) ch[i]! *= g;
}

export function wav(buf: Stereo): Buffer {
  const n = buf[0].length;
  const out = Buffer.alloc(44 + n * 4);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + n * 4, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(SR, 24);
  out.writeUInt32LE(SR * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[0][i]!)) * 32767), 44 + i * 4);
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[1][i]!)) * 32767), 46 + i * 4);
  }
  return out;
}

/** Lower `music` wherever `voice` is speaking (simple envelope-follower ducking). */
export function duck(music: Stereo, voice: Stereo, depth = 0.7, attack = 0.03, release = 0.35) {
  let envl = 0;
  const ka = 1 - Math.exp(-1 / (attack * SR));
  const kr = 1 - Math.exp(-1 / (release * SR));
  for (let i = 0; i < music[0].length; i++) {
    const v = Math.max(Math.abs(voice[0][i] ?? 0), Math.abs(voice[1][i] ?? 0));
    const target = v > 0.02 ? 1 : 0;
    envl += (target - envl) * (target > envl ? ka : kr);
    const g = 1 - depth * envl;
    music[0][i]! *= g;
    music[1][i]! *= g;
  }
}
