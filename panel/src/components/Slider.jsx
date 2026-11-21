import { useRef, useState } from "react";

/**
 * A parameter row in the Effect Controls way: twirl · name · blue value.
 * Drag the value sideways to scrub it (Shift: fine, Ctrl: coarse), click it to type a number,
 * double-click the name to reset. The twirl opens a slider underneath, as in After Effects.
 * `inline` drops the twirl (used under the colour wheels); `track` paints the slider rail.
 */
export default function Slider({ label, value, min, max, def = 0, step = 0.1, unit = "", digits = 1, track, onChange, inline = false }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const drag = useRef(null);
  const cancelled = useRef(false);
  const railRef = useRef(null);

  const clamp = (v) => Math.min(max, Math.max(min, v));
  const snap = (v) => clamp(Math.round(v / step) * step);

  // ---- scrubbing the value ----
  const onHotDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, v: value, moved: false };
  };
  const onHotMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 3) return;
    d.moved = true;
    const k = e.shiftKey ? 0.1 : e.ctrlKey ? 10 : 1;
    onChange(snap(d.v + dx * step * k));
  };
  const onHotUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) { cancelled.current = false; setEditing(true); }
  };

  // ---- typing a value ----
  const commit = (text) => {
    setEditing(false);
    if (cancelled.current) return;
    const v = parseFloat(String(text).replace(",", "."));
    if (Number.isFinite(v)) onChange(snap(v));
  };

  // ---- the slider under the twirl ----
  const toValue = (clientX) => {
    const r = railRef.current.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return snap(min + t * (max - min));
  };
  const pos = (v) => ((v - min) / (max - min)) * 100;
  const p = pos(clamp(value)), origin = pos(clamp(def));
  const changed = Math.abs(value - def) > step / 2;

  return (
    <div className={`param${open ? " open" : ""}${changed ? " changed" : ""}${inline ? " inline" : ""}`}>
      <div className="param-row">
        {!inline && (
          <button className="param-twirl" onClick={() => setOpen(!open)} aria-label={open ? `Hide ${label} slider` : `Show ${label} slider`}>
            <svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1 0l6 4-6 4z" /></svg>
          </button>
        )}
        <span className="param-label" onDoubleClick={() => onChange(def)} title="Double-click to reset">{label}</span>
        {editing ? (
          <input
            className="param-edit"
            autoFocus
            defaultValue={value.toFixed(digits)}
            onFocus={(e) => e.target.select()}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              else if (e.key === "Escape") { cancelled.current = true; e.currentTarget.blur(); }
            }}
          />
        ) : (
          <span className="ae-hot param-value" onPointerDown={onHotDown} onPointerMove={onHotMove} onPointerUp={onHotUp}
                title="Drag to change · click to type">
            {value.toFixed(digits)}{unit}
          </span>
        )}
      </div>
      {open && !inline && (
        <div
          ref={railRef}
          className="param-rail"
          style={track ? { background: track } : undefined}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onChange(toValue(e.clientX)); }}
          onPointerMove={(e) => { if (e.buttons & 1) onChange(toValue(e.clientX)); }}
          onDoubleClick={() => onChange(def)}
        >
          {!track && <div className="param-fill" style={{ left: `${Math.min(p, origin)}%`, width: `${Math.abs(p - origin)}%` }} />}
          <div className="param-thumb" style={{ left: `${p}%` }} />
        </div>
      )}
    </div>
  );
}
