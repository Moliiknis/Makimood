// JavaScript port of the Moodbox grading math, used for previews only — AE renders with the plugin.
// Must stay in sync with kLooks / Resolve / GradePixel in Moodbox.cpp.

const Z = [0, 0, 0];
const ONE = [1, 1, 1];

function look(exposure, contrast, saturation, temperature, tint, lift, gamma, gain,
              shadowColor, shadowAmount, highColor, highAmount, fade, rolloff, vignette) {
  return { exposure, contrast, saturation, temperature, tint, lift, gamma, gain,
           shadowColor, shadowAmount, highColor, highAmount, fade, rolloff, vignette };
}

export const LOOKS = [
  { name: "None",          mood: "no look",          l: look(0, 1, 1, 0, 0, Z, ONE, ONE, Z, 0, Z, 0, 0, 0, 0) },
  { name: "Teal & Orange", mood: "blockbuster",      l: look(0, 1.15, 1.1, 0.05, 0, Z, ONE, ONE, [0, 0.55, 0.6], 0.35, [1, 0.6, 0.25], 0.3, 0, 0.3, 0.15) },
  { name: "Warm Film",     mood: "warm film",        l: look(0, 1.08, 0.95, 0.35, 0, [0.03, 0.02, 0], [1.03, 1, 0.95], ONE, Z, 0, [1, 0.8, 0.55], 0.15, 0.15, 0.5, 0.2) },
  { name: "Cold Night",    mood: "night",            l: look(-0.4, 1.15, 0.75, -0.45, 0, Z, ONE, ONE, [0.1, 0.25, 0.6], 0.35, Z, 0, 0, 0.3, 0.3) },
  { name: "Bleach",        mood: "hard contrast",   l: look(0, 1.35, 0.45, 0, 0, Z, ONE, ONE, Z, 0, Z, 0, 0, 0.2, 0.15) },
  { name: "Faded Matte",   mood: "matte",            l: look(0, 0.85, 0.85, 0.05, 0, [0.02, 0.02, 0.04], ONE, ONE, Z, 0, [1, 0.85, 0.65], 0.12, 0.45, 0.2, 0) },
  { name: "Golden Hour",   mood: "sunset",           l: look(0.15, 1.05, 1.15, 0.6, 0.05, Z, ONE, ONE, Z, 0, [1, 0.75, 0.3], 0.35, 0, 0.5, 0.2) },
  { name: "Neon Dusk",     mood: "neon",             l: look(0, 1.15, 1.3, -0.05, 0.1, Z, ONE, ONE, [0.6, 0.1, 0.7], 0.4, [0.2, 0.9, 1], 0.3, 0, 0.2, 0.25) },
  { name: "Noir",          mood: "b&w",              l: look(-0.1, 1.4, 0, 0, 0, Z, ONE, ONE, Z, 0, Z, 0, 0, 0.3, 0.35) },
  { name: "Vintage",       mood: "retro",            l: look(0, 0.92, 0.75, 0.25, -0.15, Z, ONE, ONE, [0.2, 0.4, 0.3], 0.2, [1, 0.9, 0.5], 0.25, 0.3, 0.2, 0.3) },
  { name: "Arctic",        mood: "cold light",       l: look(0.25, 0.95, 0.65, -0.35, 0, Z, ONE, ONE, Z, 0, [0.7, 0.9, 1], 0.25, 0, 0.4, 0) },
  { name: "Emerald",       mood: "emerald",          l: look(0, 1.15, 0.85, 0, -0.3, Z, ONE, ONE, [0.05, 0.5, 0.3], 0.35, Z, 0, 0, 0.2, 0.25) },
];

export const WHEEL_NAMES = ["Shadows", "Midtones", "Highlights"];
export const CURVE_NAMES = ["RGB", "Red", "Green", "Blue"];
export const CURVE_X = [0, 25, 50, 75, 100];

// Panel state in AE units. `look` is the 1-based popup value.
export const DEFAULTS = {
  look: 2, strength: 100, exposure: 0, contrast: 100, saturation: 100, temperature: 0, tint: 0,
  shadowColor: [40 / 255, 110 / 255, 1], shadowAmount: 0,
  highColor: [1, 170 / 255, 80 / 255], highAmount: 0,
  fade: 0, rolloff: 0, vignette: 0, vignetteSize: 100, vignetteSoftness: 50, grain: 0,
  wheels: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
  curves: CURVE_NAMES.map(() => [...CURVE_X]),
};

// State key -> Moodbox effect param name.
const SCALARS = {
  look: "Look", strength: "Strength", exposure: "Exposure", contrast: "Contrast", saturation: "Saturation",
  temperature: "Temperature", tint: "Tint", shadowColor: "Shadows Tone", shadowAmount: "Shadows Tone Amount",
  highColor: "Highlights Tone", highAmount: "Highlights Tone Amount", fade: "Fade", rolloff: "Highlight Rolloff",
  vignette: "Vignette", vignetteSize: "Vignette Size", vignetteSoftness: "Vignette Softness", grain: "Grain",
};
const AXES = ["X", "Y", "Level"];

/** [[paramName, getter, setter]] for every effect param. */
function paramTable() {
  const rows = Object.entries(SCALARS).map(([key, name]) => [name, (s) => s[key], (s, v) => { s[key] = v; }]);
  WHEEL_NAMES.forEach((w, r) => AXES.forEach((a, k) =>
    rows.push([`${w} ${a}`, (s) => s.wheels[r][k], (s, v) => { s.wheels[r][k] = v; }])));
  CURVE_NAMES.forEach((c, i) => CURVE_X.forEach((x, k) =>
    rows.push([`${c} ${x}`, (s) => s.curves[i][k], (s, v) => { s.curves[i][k] = v; }])));
  return rows;
}
const PARAMS = paramTable();

export const PARAM_NAMES = PARAMS.map((p) => p[0]);

export function cloneState(s) {
  return { ...s, shadowColor: [...s.shadowColor], highColor: [...s.highColor],
           wheels: s.wheels.map((w) => [...w]), curves: s.curves.map((c) => [...c]) };
}

export function serialize(state) {
  return PARAMS.map(([name, get]) => {
    const v = get(state);
    return `${name}=${Array.isArray(v) ? v.map((n) => +n.toFixed(5)).join(",") : +(+v).toFixed(4)}`;
  }).join("\n");
}

export function deserialize(text, base = DEFAULTS) {
  const state = cloneState(base);
  const byName = new Map(PARAMS.map((p) => [p[0], p[2]]));
  for (const line of text.split("\n")) {
    const eq = line.indexOf("=");
    const set = eq > 0 && byName.get(line.slice(0, eq));
    if (!set) continue;
    const raw = line.slice(eq + 1);
    set(state, raw.includes(",") ? raw.split(",").slice(0, 3).map(Number) : Number(raw));
  }
  return state;
}

// ---------- math ----------

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linearToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

const DECODE = new Float32Array(256).map((_, i) => srgbToLinear(i / 255));
// Encode LUT over linear 0..4; beyond that fall back to Math.pow.
const ENC_MAX = 4, ENC_N = 8192;
const ENCODE = new Float32Array(ENC_N + 1).map((_, i) => linearToSrgb((i / ENC_N) * ENC_MAX));
function encode(v) {
  if (v <= 0) return v * 12.92;
  if (v >= ENC_MAX) return linearToSrgb(v);
  const f = (v / ENC_MAX) * ENC_N, i = f | 0;
  return ENCODE[i] + (ENCODE[i + 1] - ENCODE[i]) * (f - i);
}

export function hueToRgb(hue) {
  const h = (hue - Math.floor(hue)) * 6;
  return [clamp(Math.abs(h - 3) - 1, 0, 1), clamp(2 - Math.abs(h - 2), 0, 1), clamp(2 - Math.abs(h - 4), 0, 1)];
}

function wheelOffset([x, y, level]) {
  const mag = Math.min(1, Math.hypot(x, y));
  let rgb = [0, 0, 0];
  if (mag > 1e-5) {
    rgb = hueToRgb(Math.atan2(y, x) / (2 * Math.PI));
    const l = luma(rgb[0], rgb[1], rgb[2]);
    rgb = rgb.map((c) => (c - l) * mag * 0.25);
  }
  return rgb.map((c) => c + level * 0.25);
}

/** Monotone cubic through points at x = 0, .25, .5, .75, 1 (same as BuildCurve in C++). */
export function curveSampler(ys) {
  const n = ys.length, h = 1 / (n - 1);
  const delta = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) delta.push((ys[i + 1] - ys[i]) / h);
  m[0] = delta[0];
  m[n - 1] = delta[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = delta[i - 1] * delta[i] <= 0 ? 0 : (delta[i - 1] + delta[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (delta[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / delta[i], b = m[i + 1] / delta[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * delta[i]; m[i + 1] = t * b * delta[i]; }
  }
  return (x) => {
    if (x <= 0) return ys[0] + x;
    if (x >= 1) return ys[n - 1] + (x - 1);
    const i = Math.min((x / h) | 0, n - 2);
    const t = (x - i * h) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] +
           (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

const CURVE_LUT = 1024;
function curveLut(points) {
  const f = curveSampler(points.map((p) => p / 100));
  const lut = new Float32Array(CURVE_LUT + 1);
  for (let k = 0; k <= CURVE_LUT; k++) lut[k] = f(k / CURVE_LUT);
  return lut;
}
function applyLut(lut, v) {
  if (v <= 0) return lut[0] + v;
  if (v >= 1) return lut[CURVE_LUT] + (v - 1);
  const f = v * CURVE_LUT, i = f | 0;
  return lut[i] + (lut[i + 1] - lut[i]) * (f - i);
}

function toneOffset(off, color, amount) {
  const l = luma(color[0], color[1], color[2]);
  for (let c = 0; c < 3; c++) off[c] += (color[c] - l) * amount;
}

/** State in AE units -> resolved grading (mirror of Resolve() in C++). */
export function resolve(p) {
  const L = LOOKS[clamp((p.look | 0) - 1, 0, LOOKS.length - 1)].l;
  const s = p.strength / 100;
  const temperature = L.temperature * s + p.temperature / 100;
  const tint = L.tint * s + p.tint / 100;
  const exposure = Math.pow(2, L.exposure * s + p.exposure);
  const g = {
    wb: [
      Math.max(0.05, (1 + 0.3 * temperature) * (1 + 0.1 * tint)) * exposure,
      Math.max(0.05, 1 - 0.25 * tint) * exposure,
      Math.max(0.05, (1 - 0.3 * temperature) * (1 + 0.1 * tint)) * exposure,
    ],
    rolloff: clamp(L.rolloff * s + p.rolloff / 100, 0, 2),
    contrast: lerp(1, L.contrast, s) * (p.contrast / 100),
    saturation: lerp(1, L.saturation, s) * (p.saturation / 100),
    lift: [0, 1, 2].map((c) => L.lift[c] * s),
    gamma: [0, 1, 2].map((c) => Math.max(0.05, lerp(1, L.gamma[c], s))),
    gain: [0, 1, 2].map((c) => lerp(1, L.gain[c], s)),
    wheelOff: p.wheels.map((w) => wheelOffset(w.map((v) => v / 100))),
    shadowOff: [0, 0, 0],
    highOff: [0, 0, 0],
    curves: p.curves.map((pts) => (pts.every((v, k) => Math.abs(v - CURVE_X[k]) < 0.01) ? null : curveLut(pts))),
    fade: clamp(L.fade * s + p.fade / 100, 0, 1),
    vignette: clamp(L.vignette * s + p.vignette / 100, -1, 1),
    vigMid: 0.75 * (p.vignetteSize / 100),
    vigSoft: 0.02 + 0.7 * (p.vignetteSoftness / 100),
    grain: p.grain / 100,
  };
  toneOffset(g.shadowOff, L.shadowColor, L.shadowAmount * s);
  toneOffset(g.shadowOff, p.shadowColor, p.shadowAmount / 100);
  toneOffset(g.highOff, L.highColor, L.highAmount * s);
  toneOffset(g.highOff, p.highColor, p.highAmount / 100);
  return g;
}

function hash(x, y) {
  let h = (Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return (h & 0xffffff) / 8388607.5 - 1;
}

/** Grades `src` ImageData into `dst` (same size) with the given panel state. */
export function render(src, dst, state) {
  const g = resolve(state);
  const { width: w, height: h } = src;
  const s = src.data, d = dst.data;
  const vig = Math.abs(g.vignette) > 1e-4;
  const gammaOn = g.gamma.some((v) => v !== 1);
  const [cm, cr, cg, cb] = g.curves;
  const fadeA = g.fade * 0.15, fadeB = 1 - g.fade * 0.25;
  const dc = [0, 0, 0];

  for (let y = 0; y < h; y++) {
    const dy = (y + 0.5 - h / 2) / (h / 2);
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const a = s[o + 3];
      if (a === 0) { d[o] = d[o + 1] = d[o + 2] = d[o + 3] = 0; continue; }

      for (let c = 0; c < 3; c++) {
        let lin = DECODE[s[o + c]] * g.wb[c];
        if (g.rolloff > 0 && lin > 0) lin = (lin * (1 + g.rolloff)) / (1 + g.rolloff * lin);
        let v = encode(lin);
        v = 0.45 + (v - 0.45) * g.contrast;
        v = v * g.gain[c] + g.lift[c] * (1 - v);
        dc[c] = gammaOn && v > 0 ? Math.pow(v, 1 / g.gamma[c]) : v;
      }

      let l = clamp(luma(dc[0], dc[1], dc[2]), 0, 1);
      const wSh = (1 - l) * (1 - l), wHi = l * l, wMid = 2 * l * (1 - l);
      let r = dc[0] + g.wheelOff[0][0] * wSh + g.wheelOff[1][0] * wMid + g.wheelOff[2][0] * wHi + g.shadowOff[0] * wSh + g.highOff[0] * wHi;
      let gg = dc[1] + g.wheelOff[0][1] * wSh + g.wheelOff[1][1] * wMid + g.wheelOff[2][1] * wHi + g.shadowOff[1] * wSh + g.highOff[1] * wHi;
      let b = dc[2] + g.wheelOff[0][2] * wSh + g.wheelOff[1][2] * wMid + g.wheelOff[2][2] * wHi + g.shadowOff[2] * wSh + g.highOff[2] * wHi;

      l = luma(r, gg, b);
      r = l + (r - l) * g.saturation;
      gg = l + (gg - l) * g.saturation;
      b = l + (b - l) * g.saturation;

      if (cm) { r = applyLut(cm, r); gg = applyLut(cm, gg); b = applyLut(cm, b); }
      if (cr) r = applyLut(cr, r);
      if (cg) gg = applyLut(cg, gg);
      if (cb) b = applyLut(cb, b);

      let vm = 1;
      if (vig) {
        const dx = (x + 0.5 - w / 2) / (w / 2);
        const rr = Math.sqrt(dx * dx + dy * dy) * 0.70710678;
        vm = Math.max(0, 1 - g.vignette * smoothstep(g.vigMid - g.vigSoft, g.vigMid + g.vigSoft, rr));
      }
      r = (fadeA + r * fadeB) * vm;
      gg = (fadeA + gg * fadeB) * vm;
      b = (fadeA + b * fadeB) * vm;

      if (g.grain > 0) {
        const lc = clamp(luma(r, gg, b), 0, 1);
        const n = hash(x, y) * g.grain * 0.09 * (0.25 + 3 * lc * (1 - lc));
        r += n; gg += n; b += n;
      }

      d[o] = r * 255 + 0.5; // Uint8ClampedArray clamps and rounds down
      d[o + 1] = gg * 255 + 0.5;
      d[o + 2] = b * 255 + 0.5;
      d[o + 3] = a;
    }
  }
}

/** A neutral state that shows only the given look (for library thumbnails). */
export function lookOnly(lookIndex) {
  return { ...cloneState(DEFAULTS), look: lookIndex + 1 };
}
