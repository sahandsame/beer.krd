/**
 * Reel #01 «ئینستاگرامەکەت ماڵپەڕ نییە.» as a 17-second motion graphic (1080×1920).
 * Scenes and on-screen text follow post 1's script in posts.ts.
 * The page exposes window.renderAt(seconds); src/video.ts captures it frame by frame.
 */
import { B_PATH, brandColors as C } from "@beer/ui/brand";
import * as S from "../audio/synth";
import type { Timeline } from "../audio/timeline";
import { HANDLE, PHONE, posts, SITE } from "../posts";

const post = posts.find((p) => p.n === 1);
if (!post?.script) throw new Error("Post 1 script missing");
const lines = post.script.map((s) => s.text);

// Fictional competitor used in the demo scenes.
const QUERY = "باشترین کافێ لە هەولێر";

const bars = [3, 2, 3, 2, 3, 2, 3, 6, 3, 3, 4, 3, 3, 2, 4, 3, 2, 3, 2, 4, 2, 3, 5, 2, 3, 3, 7];

/** Layouts: 9:16 for Reels, and a native 4:5 layout for feed posts (Meta's "Create post"). */
export const FORMATS = {
  reel: {
    w: 1080,
    h: 1920,
    brandTop: 70,
    capTop: 170,
    capSize: 68,
    phoneTop: 480,
    phoneScale: 1,
    endGap: 40,
    bmark: 420,
    tag: 76,
    cta: 44,
  },
  feed: {
    w: 1080,
    h: 1350,
    brandTop: 46,
    capTop: 112,
    capSize: 58,
    phoneTop: 300,
    phoneScale: 0.89,
    endGap: 26,
    bmark: 300,
    tag: 64,
    cta: 38,
  },
} as const;
export type Format = keyof typeof FORMATS;

export function reelHtml(format: Format = "reel"): string {
  const F = FORMATS[format];
  const barcode = bars
    .map((w, i) => {
      const fill = i < 10 ? C.lime : i < 13 ? C.ink : C.white;
      return `<i class="bar" style="width:${w * 4}px;background:${fill}"></i>`;
    })
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@600;700&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${F.w}px;height:${F.h}px;overflow:hidden;background:${C.green}}
#stage{position:relative;width:${F.w}px;height:${F.h}px;overflow:hidden;font-family:Vazirmatn,sans-serif;color:${C.white};
  background:radial-gradient(120% 70% at 80% 0%,#0b4a42 0%,${C.green} 55%,#042621 100%)}
.grid{position:absolute;inset:0;background-image:linear-gradient(to right,rgba(250,255,254,.05) 1px,transparent 1px),linear-gradient(to bottom,rgba(250,255,254,.05) 1px,transparent 1px);background-size:72px 72px}
.brand{position:absolute;top:${F.brandTop}px;left:70px;display:flex;align-items:center;gap:16px;font-family:"JetBrains Mono",monospace;letter-spacing:.25em;font-size:22px;color:${C.white}}
.brand b{color:${C.lime}}
#cap{position:absolute;top:${F.capTop}px;left:70px;right:70px;direction:rtl;text-align:right}
#cap p{position:absolute;right:0;left:0;font-size:${F.capSize}px;font-weight:800;line-height:1.35}
#cap p span{background:linear-gradient(transparent 70%,rgba(198,219,98,.55) 70%)}
#phoneWrap{position:absolute;left:50%;top:${F.phoneTop}px;width:640px;height:1130px;margin-left:-320px;transform:scale(${F.phoneScale});transform-origin:top center}
#phone{position:absolute;inset:0;border-radius:76px;border:16px solid #0d1f1b;background:#000;overflow:hidden;
  box-shadow:40px 40px 0 -8px rgba(8,29,24,.55),0 40px 80px rgba(0,0,0,.4)}
.screen{position:absolute;inset:0;direction:rtl;overflow:hidden}
.light{background:#f4f6f5;color:#16231f}
.status{height:56px;display:flex;justify-content:space-between;align-items:center;padding:0 34px;font:600 22px "Space Grotesk",sans-serif;direction:ltr;color:#16231f}
.pill{margin:26px 28px;height:96px;border-radius:48px;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.08);display:flex;align-items:center;gap:18px;padding:0 30px;font-size:34px;font-weight:600}
.pill .mag{font-size:34px;opacity:.6}
.caret{display:inline-block;width:3px;height:40px;background:#16231f;margin-right:2px;vertical-align:middle}
.result{position:absolute;left:28px;right:28px;background:#fff;border-radius:28px;padding:26px 28px;box-shadow:0 4px 16px rgba(0,0,0,.07);border:4px solid transparent}
.result .url{font:500 20px "JetBrains Mono",monospace;color:#3a7d5b;direction:ltr;text-align:right}
.result h4{font-size:32px;color:#1a4fa8;margin:6px 0}
.result p{font-size:24px;color:#4b5a55;line-height:1.5}
.ghost{position:absolute;left:28px;right:28px;border:4px dashed #d9534f;border-radius:28px;padding:28px;text-align:center;color:#d9534f;font-size:32px;font-weight:800;background:rgba(217,83,79,.06)}
.kb{position:absolute;left:0;right:0;bottom:0;height:420px;background:#d6dbd9;padding:18px 10px;display:grid;grid-template-rows:repeat(4,1fr);gap:12px;direction:ltr}
.kb div{display:flex;gap:8px;justify-content:center}
.kb i{display:block;flex:0 0 50px;height:76px;border-radius:10px;background:#fff;box-shadow:0 2px 0 #aab3b0}
.kb .wide{flex:0 0 300px}.kb .act{flex:0 0 110px;background:#1a73e8}
.tap{position:absolute;width:120px;height:120px;border-radius:50%;background:rgba(26,79,168,.25);pointer-events:none}
.site{background:#fbf6ee;color:#3b2a1d}
.site .hero{height:300px;background:linear-gradient(135deg,#6b4226,#c08552);color:#fff;display:flex;flex-direction:column;justify-content:flex-end;padding:30px}
.site .hero h3{font-size:54px;font-weight:800}.site .hero p{font-size:24px;opacity:.9}
.blk{margin:22px 26px;border-radius:24px;background:#fff;padding:22px 26px;box-shadow:0 3px 12px rgba(0,0,0,.06)}
.blk h5{font-size:26px;margin-bottom:10px;color:#6b4226}
.menu li{list-style:none;display:flex;justify-content:space-between;font-size:26px;padding:6px 0;border-bottom:1px solid #f0e6d8}
.map{height:150px;border-radius:16px;position:relative;background:#e8efe9;background-image:linear-gradient(#d4ddd6 2px,transparent 2px),linear-gradient(90deg,#d4ddd6 2px,transparent 2px);background-size:40px 40px}
.pin{position:absolute;left:46%;top:24%;font-size:56px}
.wa{margin:22px 26px;height:92px;border-radius:46px;background:#25d366;color:#fff;font-size:32px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:14px}
.ig{background:#fff;color:#111}
.ig .head{display:flex;align-items:center;gap:16px;padding:18px 26px;font-size:26px;font-weight:700}
.ig .av{width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#c08552,#6b4226)}
.ig .img{height:430px;background:#efe3d3;display:grid;place-items:center;font-size:180px}
.ig .acts{padding:14px 26px;font-size:34px;letter-spacing:12px}
.cm{position:absolute;right:26px;left:26px;font-size:28px;padding:6px 0}
.cm b{margin-left:10px}
.reply{position:absolute;right:20px;left:20px;font-size:30px;padding:16px 20px;border-radius:20px;background:#fdecea;border:3px solid #e0675f;font-weight:700}
#end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${F.endGap}px;direction:rtl}
#bmark{width:${F.bmark}px;height:${Math.round((F.bmark * 500) / 412)}px;overflow:visible}
#bars{display:flex;gap:7px;align-items:flex-end;height:60px;direction:ltr}
.bar{display:block;height:60px;transform-origin:bottom}
#tag{font-size:${F.tag}px;font-weight:800;text-align:center}
#cta{font-size:${F.cta}px;font-weight:800;background:${C.lime};color:${C.ink};border-radius:999px;padding:22px 50px;box-shadow:12px 12px 0 ${C.ink}}
#cta span{direction:ltr;unicode-bidi:isolate;font-family:"Space Grotesk",sans-serif}
#handle{font:500 30px "JetBrains Mono",monospace;letter-spacing:.2em;color:#a9c4bd;direction:ltr}
</style></head><body><div id="stage">
<div class="grid"></div>
<div class="brand"><svg width="34" height="41" viewBox="-1 0 412 500"><path fill="${C.lime}" d="${B_PATH}"/></svg><span><b>Beer</b> Agency</span></div>
<div id="cap">${lines.map((l, i) => `<p id="c${i}"><span>${l}</span></p>`).join("")}</div>

<div id="phoneWrap"><div id="phone">
  <div class="screen light" id="s1">
    <div class="status"><span>9:41</span><span>●●● 5G</span></div>
    <div class="pill"><span class="mag">🔍</span><span id="q"></span><span class="caret" id="caret"></span></div>
    <div class="result" id="r1" style="top:200px"><div class="url">nergizcafe.com</div><h4>کافێ نێرگز · هەولێر</h4><p>مینیو، شوێن، کاتی کارکردن و داواکردن بە واتساپ</p></div>
    <div class="result" id="r2" style="top:410px"><div class="url">maps</div><h4>٣ کافێ لە نزیک تۆ</h4><p>کافێ نێرگز · کافێ ئاسۆ · کافێ شار</p></div>
    <div class="result" id="r3" style="top:600px"><div class="url">blog.example</div><h4>باشترین ١٠ کافێ لە هەولێر</h4><p>لیستێکی نوێ بۆ ساڵی ٢٠٢٦</p></div>
    <div class="ghost" id="ghost" style="top:810px">کافێکەی تۆ؟ ✗<br><span style="font-size:24px;font-weight:600">لە ئەنجامەکاندا نییە</span></div>
    <div class="kb" id="kb"><div><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div><i></i><i class="wide"></i><i class="act"></i></div></div>
    <div class="tap" id="tap" style="left:250px;top:250px"></div>
  </div>
  <div class="screen site" id="s2">
    <div class="status" style="color:#fff;position:absolute;width:100%;z-index:2"><span>9:41</span><span>●●● 5G</span></div>
    <div class="hero"><h3>کافێ نێرگز ☕</h3><p>هەولێر · ڕۆژانە ٨ی بەیانی تا ١٢ی شەو</p></div>
    <div class="blk" id="b1"><h5>مینیو</h5><ul class="menu"><li><span>قاوەی تورکی</span><span>☕</span></li><li><span>لاتێ</span><span>🥛</span></li><li><span>چای</span><span>🫖</span></li><li><span>کێکی شوکولاتە</span><span>🍰</span></li></ul></div>
    <div class="blk" id="b2"><h5>شوێن</h5><div class="map"><span class="pin">📍</span></div></div>
    <div class="wa" id="b3">💬 داواکردن بە واتساپ</div>
  </div>
  <div class="screen ig" id="s3">
    <div class="status"><span>9:41</span><span>●●● 5G</span></div>
    <div class="head"><span class="av"></span><span dir="ltr">your_cafe</span></div>
    <div class="img">☕</div>
    <div class="acts">♡ 💬 ↗</div>
    <div class="cm" id="m0" style="top:640px"><b>ahmad.k</b> نرخ؟</div>
    <div class="cm" id="m1" style="top:690px"><b>sara_92</b> لە کوێن؟</div>
    <div class="cm" id="m2" style="top:740px"><b>dler.h</b> نرخی چەندە؟ 🙏</div>
    <div class="cm" id="m3" style="top:790px"><b>niga</b> کەی دەکرێنەوە؟</div>
    <div class="reply" id="m4" style="top:860px"><b dir="ltr">your_cafe</b> نرخ لە دایرێکت 📩</div>
  </div>
</div></div>

<div id="end">
  <svg id="bmark" viewBox="-1 0 412 500"><defs><linearGradient id="sh" x1="0" y1="0" x2="1" y2="1"><stop offset=".05" stop-color="${C.ink}" stop-opacity=".9"/><stop offset=".6" stop-color="${C.ink}" stop-opacity=".18"/><stop offset="1" stop-color="${C.ink}" stop-opacity="0"/></linearGradient><filter id="bl" x="-10%" y="-10%" width="130%" height="130%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <path id="shadow" fill="url(#sh)" filter="url(#bl)" d="M362.6 39.2L582.6 259.2C604.3 280.8 616 311.1 616 348C616 396 591 431 548 449C601 468 630 514 630 572C630 660 566 718 470 718H219L-1 498H250C346 498 410 440 410 352C410 294 381 248 328 229C371 211 396 176 396 128C396 91.1 384.3 60.8 362.6 39.2Z"/>
    <path fill="${C.lime}" d="${B_PATH}"/></svg>
  <div id="bars">${barcode}</div>
  <p id="tag">${lines[4]}</p>
  <p id="cta">نامە بنێرە · <span>${PHONE}</span></p>
  <p id="handle">${HANDLE} · ${SITE}</p>
</div>
</div>
<script>
const $ = (id) => document.getElementById(id);
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const out = (x) => 1 - Math.pow(1 - x, 3);
const back = (x) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const set = (el, o, tf) => { el.style.opacity = o; el.style.transform = tf || ""; };
const QUERY = ${JSON.stringify(QUERY)};
// On-screen captions: [start, end] per script line (the last one is shown in the end card instead).
const CAPS = [[0.15, 2], [2, 5], [5, 9], [9, 13]];

window.renderAt = (t) => {
  CAPS.forEach(([a, b], i) => {
    const inn = out(seg(t, a, a + 0.35)), gone = seg(t, b - 0.25, b);
    set($("c" + i), inn * (1 - gone), "translateY(" + (30 * (1 - inn) - 20 * gone) + "px)");
  });
  $("c4").style.opacity = 0;

  // Phone: enters, then leaves for the end card.
  const pin = out(seg(t, 0, 0.5)), pout = seg(t, 13, 13.6);
  set($("phone"), pin * (1 - pout), "translateY(" + (120 * (1 - pin) + 260 * out(pout)) + "px) scale(" + (1 - 0.25 * out(pout)) + ")");

  // Scene 1–2: search, typing, results.
  const typed = Math.floor(QUERY.length * seg(t, 0.35, 1.7));
  $("q").textContent = QUERY.slice(0, typed);
  $("caret").style.opacity = t < 2 ? (Math.floor(t * 3) % 2 ? 1 : 0) : 0;
  const kb = out(seg(t, 1.85, 2.15));
  set($("kb"), 1 - kb, "translateY(" + 100 * kb + "%)");
  ["r1", "r2", "r3"].forEach((id, i) => {
    const p = out(seg(t, 2.05 + i * 0.22, 2.45 + i * 0.22));
    set($(id), p, "translateY(" + 40 * (1 - p) + "px)");
  });
  const glow = seg(t, 2.9, 3.2) * (t < 5.2 ? 1 : 0);
  $("r1").style.borderColor = "rgba(198,219,98," + glow + ")";
  $("r1").style.boxShadow = glow ? "0 0 0 " + (6 + 4 * Math.sin(t * 8)) + "px rgba(198,219,98,.35)" : "";
  const g = back(seg(t, 3.5, 3.9));
  set($("ghost"), seg(t, 3.5, 3.7), "scale(" + (0.85 + 0.15 * g) + ") rotate(" + (t > 3.9 && t < 4.4 ? Math.sin(t * 40) * 1.5 : 0) + "deg)");

  // Scene 3: tap the competitor, open their site.
  const tp = seg(t, 5.0, 5.45);
  set($("tap"), tp > 0 && tp < 1 ? 1 - tp : 0, "scale(" + (0.4 + 1.4 * tp) + ")");
  const s2 = out(seg(t, 5.4, 5.85));
  $("s2").style.transform = "translateX(" + (-100 * (1 - s2)) + "%)";
  $("s2").style.opacity = t >= 5.4 ? 1 : 0;
  [["b1", 5.9], ["b2", 6.7], ["b3", 7.5]].forEach(([id, a]) => {
    const p = back(seg(t, a, a + 0.45));
    set($(id), seg(t, a, a + 0.2), "translateY(" + 30 * (1 - p) + "px) scale(" + (0.9 + 0.1 * p) + ")");
  });
  if (t > 8) $("b3").style.transform = "scale(" + (1 + 0.04 * Math.sin((t - 8) * 9)) + ")";

  // Scene 4: your Instagram, flooded with questions.
  const s3 = out(seg(t, 9, 9.45));
  $("s3").style.transform = "translateY(" + 100 * (1 - s3) + "%)";
  $("s3").style.opacity = t >= 9 ? 1 : 0;
  [9.6, 10.05, 10.5, 10.95].forEach((a, i) => {
    const p = out(seg(t, a, a + 0.3));
    set($("m" + i), p, "translateX(" + (-30 * (1 - p)) + "px)");
  });
  const r = back(seg(t, 11.6, 12.0));
  set($("m4"), seg(t, 11.6, 11.75), "scale(" + (0.8 + 0.2 * r) + ") rotate(" + (t > 12 && t < 12.5 ? Math.sin(t * 50) * 1.2 : 0) + "deg)");

  // Scene 5: end card.
  const e = seg(t, 13.3, 13.6);
  $("end").style.opacity = e;
  const bm = back(seg(t, 13.4, 14.1));
  $("bmark").style.transform = "scale(" + (0.6 + 0.4 * bm) + ")";
  $("shadow").style.opacity = seg(t, 13.9, 14.5);
  document.querySelectorAll(".bar").forEach((b, i) => {
    b.style.transform = "scaleY(" + out(seg(t, 14.0 + i * 0.025, 14.3 + i * 0.025)) + ")";
  });
  [["tag", 14.4], ["cta", 15.0], ["handle", 15.4]].forEach(([id, a]) => {
    const p = out(seg(t, a, a + 0.4));
    set($(id), p, "translateY(" + 30 * (1 - p) + "px)");
  });
};
window.renderAt(0);
</script></body></html>`;
}

// ── Sound: voiceover, music and effects ──────────────────────

/** Scene boundaries on the animation clock (see renderAt above). */
export const SCENES = [
  { start: 0, end: 2 },
  { start: 2, end: 5 },
  { start: 5, end: 9 },
  { start: 9, end: 13 },
  { start: 13, end: 17 },
];

/**
 * Spoken Kurdish (Sorani) lines, one per scene, with ElevenLabs v4 delivery tags.
 * Voice: "Sara – Neutral Persian Female": warm, clear, measured (Persian is close to Sorani). Clips are
 * committed in assets/voice/, so re-rendering never re-generates them.
 */
export const VOICE = [
  "[warmly] کڕیارێک لە گووگڵ بەدوای باشترین کافێدا دەگەڕێت…",
  "[warmly] ڕکابەرەکەت دەردەکەوێت… بەڵام تۆ نا.",
  "[warmly] مینیو، شوێن، داواکردن بە واتساپ… هەمووی لە یەک شوێندا.",
  "[sarcastic] تۆش هێشتا دەڵێیت: نرخ لە دایرێکت.",
  "[warmly] ماڵپەڕەکەت لە پێنج ڕۆژدا ئامادە دەکەین. ئێستا نامەمان بۆ بنێرە. ئاژانسی بیر.",
];

/** When each line starts, on the animation clock (a beat after its scene begins). */
export const VOICE_AT = [0.25, 2.2, 5.6, 9.3, 13.6];

/** Original music bed + sound effects, laid out on the real (stretched) timeline. */
export function soundtrack(tl: Timeline): { music: S.Stereo; sfx: S.Stereo } {
  const T = tl.total;
  const music = S.silence(T + 0.5);
  const sfx = S.silence(T + 0.5);
  const at = (a: number) => tl.toReal(a);

  // Music: 100 BPM, Am – F – C – G, resolving to C major on the end card.
  const beat = 0.6;
  const bar = beat * 4;
  const endCard = at(13.4);
  const drumsFrom = at(2);
  const chords: Array<{ root: number; notes: number[] }> = [
    { root: 45, notes: [57, 60, 64] },
    { root: 41, notes: [53, 57, 60] },
    { root: 48, notes: [60, 64, 67] },
    { root: 43, notes: [55, 59, 62] },
  ];
  for (let b = 0, t0 = 0; t0 < endCard - 0.05; b++, t0 += bar) {
    const len = Math.min(bar, endCard - t0);
    const c = chords[b % chords.length]!;
    S.pad(music, t0, len, c.notes, 0.07);
    for (let q = 0; q < 4; q++) {
      const t = t0 + q * beat;
      if (t >= endCard) break;
      S.bass(music, t, beat * 0.9, c.root, q % 2 === 0 ? 0.2 : 0.14);
      S.pluck(music, t + beat / 2, c.notes[(q + b) % 3]! + 12, 0.05, q % 2 ? 0.4 : -0.4);
      for (const h of [0, 0.5]) S.hat(music, t + h * beat, h ? 0.08 : 0.11, 0.3);
      if (t >= drumsFrom) {
        if (q === 0 || q === 2) S.kick(music, t, 0.75);
        if (q === 1 || q === 3) S.snare(music, t, 0.28);
      }
    }
  }
  S.riser(music, endCard - 1.1, 1.1, 0.14);
  S.pad(music, endCard, T - endCard, [60, 64, 67, 72], 0.1);
  S.bass(music, endCard, 1.5, 36, 0.3);

  // Effects, synced to the animation.
  const query = "باشترین کافێ لە هەولێر";
  for (let k = 1; k <= query.length; k++)
    S.click(sfx, at(0.35 + 1.35 * (k / query.length)) - 0.01, 0.16);
  S.whoosh(sfx, at(0), 0.5, 0.18);
  S.whoosh(sfx, at(1.85), 0.45, 0.16, false);
  [2.05, 2.27, 2.49].forEach((a, i) => S.pop(sfx, at(a), 0.16, 1 + i * 0.12));
  S.ping(sfx, at(2.95), 0.1, 91);
  S.buzz(sfx, at(3.5), 0.12);
  S.click(sfx, at(5.0), 0.3);
  S.whoosh(sfx, at(5.4), 0.45, 0.2);
  [5.9, 6.7, 7.5].forEach((a, i) => S.pop(sfx, at(a), 0.15, 0.9 + i * 0.15));
  S.whoosh(sfx, at(9.0), 0.45, 0.2);
  [9.6, 10.05, 10.5, 10.95].forEach((a, i) => S.ping(sfx, at(a), 0.13, 84 + (i % 2) * 3));
  S.buzz(sfx, at(11.6), 0.14);
  S.whoosh(sfx, at(13.0), 0.6, 0.24, false);
  S.impact(sfx, endCard, 0.55);
  S.chime(sfx, at(13.6), [72, 76, 79, 84], 0.1);
  for (let i = 0; i < 27; i++) S.click(sfx, at(14.0 + i * 0.025), 0.05);
  [14.4, 15.0].forEach((a) => S.pop(sfx, at(a), 0.12, 1.2));

  // Fade the whole bed out at the end.
  const fade = 1.2;
  for (const ch of music) {
    for (let i = 0; i < ch.length; i++) {
      const t = i / S.SR;
      if (t > T - fade) ch[i]! *= Math.max(0, (T - t) / fade);
    }
  }
  return { music, sfx };
}
