import { useEffect, useRef } from "react";
import { hueToRgb } from "../engine.js";
import Slider from "./Slider.jsx";

const SIZE = 80;

/** Hue/offset wheel. value = [x, y, level] in -100..100; x/y map to the puck, level to the slider below. */
export default function ColorWheel({ label, value, onChange }) {
  const canvasRef = useRef(null);
  const [x, y, level] = value;

  useEffect(() => {
    const c = canvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = SIZE * dpr;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(c.width, c.height);
    const r = c.width / 2;
    for (let py = 0; py < c.height; py++) {
      for (let px = 0; px < c.width; px++) {
        const dx = (px - r) / r, dy = (r - py) / r, d = Math.hypot(dx, dy);
        const o = (py * c.width + px) * 4;
        if (d > 1) continue;
        // Same hue mapping as the engine: angle from +x, counter-clockwise.
        const [cr, cg, cb] = hueToRgb(Math.atan2(dy, dx) / (2 * Math.PI));
        const sat = Math.pow(d, 0.8) * 0.85;
        const mix = (ch) => (0.16 + (ch - 0.5) * sat * 0.9 + 0.12 * d) * 255;
        img.data[o] = mix(cr); img.data[o + 1] = mix(cg); img.data[o + 2] = mix(cb);
        img.data[o + 3] = 255 * Math.min(1, (1 - d) * r * 0.6);
      }
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  const setFromPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    let ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    const d = Math.hypot(nx, ny);
    if (d > 1) { nx /= d; ny /= d; }
    // Fine control: Shift scales the movement down.
    const k = e.shiftKey ? 0.35 : 1;
    onChange([Math.round(nx * 100 * k * 10) / 10, Math.round(ny * 100 * k * 10) / 10, level]);
  };

  const puckX = 50 + x / 2, puckY = 50 - y / 2;
  const hue = Math.atan2(y, x) / (2 * Math.PI);
  const [pr, pg, pb] = hueToRgb(hue);
  const active = Math.hypot(x, y) > 0.5;

  return (
    <div className={`wheel${active || Math.abs(level) > 0.05 ? " changed" : ""}`}>
      <div
        className="wheel-disc"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setFromPointer(e); }}
        onPointerMove={(e) => { if (e.buttons & 1) setFromPointer(e); }}
        onDoubleClick={() => onChange([0, 0, level])}
        title="Drag the dot · Shift for fine control · double-click to reset"
      >
        <canvas ref={canvasRef} style={{ width: SIZE, height: SIZE }} />
        <span className="wheel-cross" />
        <span
          className="wheel-puck"
          style={{
            left: `${puckX}%`, top: `${puckY}%`,
            background: active ? `rgb(${pr * 255},${pg * 255},${pb * 255})` : "#fff",
          }}
        />
      </div>
      <div className="wheel-label">{label}</div>
      <Slider inline label="level" value={level} min={-100} max={100} def={0} step={0.5} digits={0}
              onChange={(v) => onChange([x, y, v])} />
    </div>
  );
}
