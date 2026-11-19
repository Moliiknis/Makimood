import { useRef, useState } from "react";
import { CURVE_NAMES, CURVE_X, curveSampler } from "../engine.js";

const TABS = [
  { label: "RGB", color: "#e8e8ef" },
  { label: "R", color: "#ff6b6b" },
  { label: "G", color: "#5ee0a0" },
  { label: "B", color: "#6aa8ff" },
];
const W = 240, H = 160, PAD = 8;

/** Five-point curves (points move vertically at fixed x). curves[i] = 5 values in percent. */
export default function CurveEditor({ curves, onChange }) {
  const [tab, setTab] = useState(0);
  const [drag, setDrag] = useState(-1);
  const svgRef = useRef(null);
  const points = curves[tab];

  const px = (x) => PAD + (x / 100) * (W - PAD * 2);
  const py = (y) => H - PAD - (y / 100) * (H - PAD * 2);

  const path = (pts) => {
    const f = curveSampler(pts.map((v) => v / 100));
    let d = "";
    for (let i = 0; i <= 64; i++) {
      const x = i / 64;
      d += `${i ? "L" : "M"}${px(x * 100).toFixed(1)},${py(f(x) * 100).toFixed(1)}`;
    }
    return d;
  };

  const setPoint = (k, clientY) => {
    const r = svgRef.current.getBoundingClientRect();
    const yPx = ((clientY - r.top) / r.height) * H;
    const v = Math.round(((H - PAD - yPx) / (H - PAD * 2)) * 1000) / 10;
    const next = curves.map((c) => [...c]);
    next[tab][k] = Math.min(150, Math.max(-50, v));
    onChange(next);
  };

  const resetTab = () => {
    const next = curves.map((c) => [...c]);
    next[tab] = [...CURVE_X];
    onChange(next);
  };

  return (
    <div className="curves">
      <div className="curve-tabs">
        {TABS.map((t, i) => {
          const dirty = curves[i].some((v, k) => Math.abs(v - CURVE_X[k]) > 0.05);
          return (
            <button key={t.label} className={i === tab ? "on" : ""} style={{ "--c": t.color }}
                    onClick={() => setTab(i)} title={CURVE_NAMES[i]}>
              {t.label}{dirty && <i />}
            </button>
          );
        })}
      </div>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="curve-svg" onDoubleClick={resetTab}
           onPointerMove={(e) => { if (drag >= 0 && e.buttons & 1) setPoint(drag, e.clientY); }}
           onPointerUp={() => setDrag(-1)}>
        {[25, 50, 75].map((g) => (
          <g key={g} className="curve-grid">
            <line x1={px(g)} x2={px(g)} y1={py(0)} y2={py(100)} />
            <line x1={px(0)} x2={px(100)} y1={py(g)} y2={py(g)} />
          </g>
        ))}
        <rect className="curve-frame" x={px(0)} y={py(100)} width={px(100) - px(0)} height={py(0) - py(100)} />
        <line className="curve-diag" x1={px(0)} y1={py(0)} x2={px(100)} y2={py(100)} />
        {tab === 0 && [1, 2, 3].map((i) => (
          <path key={i} d={path(curves[i])} className="curve-ghost" style={{ stroke: TABS[i].color }} />
        ))}
        <path d={path(points)} className="curve-line" style={{ stroke: TABS[tab].color }} />
        {points.map((v, k) => (
          <circle key={k} cx={px(CURVE_X[k])} cy={py(v)} r={drag === k ? 6 : 4.5}
                  className="curve-pt" style={{ "--c": TABS[tab].color }}
                  onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(k); }}
                  onPointerUp={() => setDrag(-1)} />
        ))}
      </svg>
      <div className="hint">Drag points up/down · double-click to reset the channel</div>
    </div>
  );
}
