import { useEffect, useRef, useState } from "react";
import { render } from "../engine.js";

/** Graded preview of the frame. In compare mode a draggable split shows the original on the left. */
export default function Viewer({ source, state, compare, loading, error }) {
  const canvasRef = useRef(null);
  const gradedRef = useRef(null);
  const [split, setSplit] = useState(0.5);
  const [renderMs, setRenderMs] = useState(0);

  // Grade on the next frame, coalescing bursts of slider changes.
  useEffect(() => {
    if (!source) return undefined;
    const id = requestAnimationFrame(() => {
      const c = canvasRef.current;
      if (c.width !== source.width || c.height !== source.height) {
        c.width = source.width;
        c.height = source.height;
      }
      if (!gradedRef.current || gradedRef.current.width !== source.width || gradedRef.current.height !== source.height) {
        gradedRef.current = new ImageData(source.width, source.height);
      }
      const t0 = performance.now();
      render(source, gradedRef.current, state);
      setRenderMs(Math.round(performance.now() - t0));
      paint();
    });
    return () => cancelAnimationFrame(id);
  }, [source, state]);

  useEffect(() => { paint(); }, [compare, split]);

  function paint() {
    const c = canvasRef.current, graded = gradedRef.current;
    if (!c || !graded || !source) return;
    const ctx = c.getContext("2d");
    ctx.putImageData(graded, 0, 0);
    if (compare) {
      const sx = Math.round(split * source.width);
      ctx.putImageData(source, 0, 0, 0, 0, sx, source.height);
    }
  }

  const onSplitDrag = (e) => {
    if (!(e.buttons & 1)) return;
    const r = canvasRef.current.getBoundingClientRect();
    setSplit(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  };

  return (
    <div className="viewer">
      <div className="stage">
        <div className={`frame${source ? " ready" : ""}`}
             style={source ? { aspectRatio: `${source.width} / ${source.height}` } : undefined}
             onPointerDown={(e) => { if (compare) { e.currentTarget.setPointerCapture(e.pointerId); onSplitDrag(e); } }}
             onPointerMove={compare ? onSplitDrag : undefined}>
          <canvas ref={canvasRef} />
          {compare && source && (
            <>
              <div className="split" style={{ left: `${split * 100}%` }}><span /></div>
              <div className="tag left">before</div>
              <div className="tag right">after</div>
            </>
          )}
          {!source && (
            <div className="placeholder">
              {error ? <><b>No frame</b>{error}</> : <><div className="shimmer" /><span>Grabbing a frame from the composition…</span></>}
            </div>
          )}
        </div>
      </div>
      <div className="viewer-status">
        {source && <span>{source.width}×{source.height} preview</span>}
        {source && <span>{renderMs} ms</span>}
        {loading && source && <span className="pulse">updating frame…</span>}
      </div>
    </div>
  );
}
