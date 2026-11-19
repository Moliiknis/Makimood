import { useRef } from "react";

/**
 * Drag slider. Bipolar sliders fill from their default; double-click resets.
 * `track` optionally paints the rail (e.g. a blue→orange temperature gradient).
 */
export default function Slider({ label, value, min, max, def = 0, step = 0.1, unit = "", digits = 1, track, onChange }) {
  const railRef = useRef(null);

  const toValue = (clientX) => {
    const r = railRef.current.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const v = min + t * (max - min);
    return Math.round(v / step) * step;
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(toValue(e.clientX));
  };
  const onPointerMove = (e) => {
    if (e.buttons & 1) onChange(toValue(e.clientX));
  };

  const pos = (v) => ((v - min) / (max - min)) * 100;
  const p = pos(value), origin = pos(Math.min(max, Math.max(min, def)));
  const fillLeft = Math.min(p, origin), fillWidth = Math.abs(p - origin);
  const changed = Math.abs(value - def) > step / 2;

  return (
    <div className={`slider${changed ? " changed" : ""}`} onDoubleClick={() => onChange(def)} title="Double-click to reset">
      <div className="slider-head">
        <span>{label}</span>
        <output>{value.toFixed(digits)}{unit}</output>
      </div>
      <div
        ref={railRef}
        className="slider-rail"
        style={track ? { background: track } : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
      >
        {!track && <div className="slider-fill" style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }} />}
        <div className="slider-thumb" style={{ left: `${p}%` }} />
      </div>
    </div>
  );
}
