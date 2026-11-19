// Bridge to After Effects through CEP. Outside AE (browser dev) it falls back to a demo frame.

const cep = typeof window !== "undefined" ? window.__adobe_cep__ : undefined;
export const inAE = Boolean(cep);

const ERRORS = {
  nocomp: "Open a composition",
  noplugin: "The Makimood plug-in is not installed in After Effects",
};

function evalHost(script) {
  return new Promise((resolve, reject) => {
    if (!cep) { reject(new Error("The panel is not running inside After Effects")); return; }
    cep.evalScript(script, (res) => {
      const text = String(res ?? "");
      if (text.startsWith("ok:")) resolve(text.slice(3));
      else {
        const code = text.startsWith("err:") ? text.slice(4) : text;
        reject(new Error(ERRORS[code] || code || "No response from After Effects"));
      }
    });
  });
}

const quote = (s) => JSON.stringify(s);

export const readParams = (names) => evalHost(`mbRead(${quote(names.join("\n"))})`);
export const applyParams = (text) => evalHost(`mbApply(${quote(text)})`);

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the frame"));
    img.src = src;
  });
}

/** Current comp frame (without Moodbox) as an <img>. */
export async function grabFrame() {
  if (!inAE) return loadImage(demoFrame());
  const path = await evalHost("mbGrab()");
  const fs = window.cep && window.cep.fs;
  if (!fs) throw new Error("CEP fs is not available");

  // saveFrameToPng may finish writing slightly after returning — retry briefly.
  for (let attempt = 0; attempt < 20; attempt++) {
    const res = fs.readFile(path, window.cep.encoding.Base64);
    if (res.err === 0 && res.data) {
      fs.deleteFile(path);
      return loadImage(`data:image/png;base64,${res.data}`);
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("The frame did not render");
}

/** Procedural sunset landscape used when running outside AE. */
function demoFrame() {
  const w = 1280, h = 720;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, "#2a3f73");
  sky.addColorStop(0.55, "#b9789a");
  sky.addColorStop(1, "#f2b37a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const sun = ctx.createRadialGradient(w * 0.68, h * 0.5, 0, w * 0.68, h * 0.5, h * 0.35);
  sun.addColorStop(0, "rgba(255,244,214,1)");
  sun.addColorStop(0.12, "rgba(255,226,170,0.95)");
  sun.addColorStop(1, "rgba(255,180,120,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  const ridge = (base, amp, freq, color, seed) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y = base + Math.sin(x * freq + seed) * amp + Math.sin(x * freq * 2.7 + seed * 2) * amp * 0.35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.fill();
  };
  ctx.fillStyle = "#6a5a7e"; ridge(h * 0.6, 26, 0.006, null, 1);
  ctx.fillStyle = "#3f3c56"; ridge(h * 0.68, 34, 0.009, null, 4);

  const water = ctx.createLinearGradient(0, h * 0.74, 0, h);
  water.addColorStop(0, "#c88f86");
  water.addColorStop(1, "#1d2236");
  ctx.fillStyle = water;
  ctx.fillRect(0, h * 0.74, w, h * 0.26);
  ctx.fillStyle = "rgba(255,230,190,0.55)";
  for (let i = 0; i < 26; i++) {
    const y = h * 0.76 + i * 6.5, len = 140 - i * 4;
    ctx.fillRect(w * 0.68 - len / 2 + Math.sin(i * 1.7) * 12, y, len, 2);
  }

  ctx.fillStyle = "#151726"; ridge(h * 0.86, 18, 0.004, null, 7);
  return c.toDataURL("image/png");
}
