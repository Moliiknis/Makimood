import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULTS, LOOKS, PARAM_NAMES, cloneState, deserialize, serialize } from "./engine.js";
import { applyParams, grabFrame, inAE, readParams } from "./ae.js";
import Inspector from "./components/Inspector.jsx";
import LookLibrary from "./components/LookLibrary.jsx";
import Viewer from "./components/Viewer.jsx";
import { INTERFACE } from "./interfaceConfig.js";

const PREVIEW_MAX_W = 1280;
const THUMB_W = 200;
const SAVED_KEY = "moodbox.saved.v1";

function toImageData(img, maxW) {
  const scale = Math.min(1, maxW / img.width);
  const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || []; } catch { return []; }
}
function storeSaved(list) {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch { /* storage unavailable */ }
}

export default function App() {
  const [state, setState] = useState(() => cloneState(DEFAULTS));
  const [baseline, setBaseline] = useState(null);
  const [source, setSource] = useState(null);
  const [thumbSource, setThumbSource] = useState(null);
  const [compare, setCompare] = useState(false);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(loadSaved);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Interface presets (Classic / Minimal / custom) with the gear at the end of the top bar.
  useEffect(() => { window.MakiInterface.init(INTERFACE); }, []);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(0);

  const notify = useCallback((text, isError = false) => {
    clearTimeout(toastTimer.current);
    setToast({ text, isError, key: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const update = useCallback((patch) => setState((s) => ({ ...s, ...patch })), []);

  const refreshFrame = useCallback(async () => {
    setLoading(true);
    try {
      const img = await grabFrame();
      setSource(toImageData(img, PREVIEW_MAX_W));
      setThumbSource(toImageData(img, THUMB_W));
      setError(null);
    } catch (e) {
      setError(e.message);
      notify(e.message, true);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const readFromAE = useCallback(async () => {
    if (!inAE) return;
    try {
      const text = await readParams(PARAM_NAMES);
      if (text) {
        const s = deserialize(text);
        setState(s);
        setBaseline(s);
      }
    } catch (e) {
      notify(e.message, true);
    }
  }, [notify]);

  useEffect(() => {
    readFromAE();
    refreshFrame();
  }, [readFromAE, refreshFrame]);

  const apply = useCallback(async () => {
    try {
      const layer = await applyParams(serialize(state));
      setBaseline(cloneState(state));
      notify(`Applied → ${layer}`);
    } catch (e) {
      notify(e.message, true);
    }
  }, [state, notify]);

  const cancel = () => {
    setState(baseline ? cloneState(baseline) : cloneState(DEFAULTS));
    notify("Restored settings from the effect");
  };

  const resetAll = () => {
    setState((s) => ({ ...cloneState(DEFAULTS), look: s.look }));
    notify("Manual settings reset");
  };

  const saveCurrent = () => {
    const name = `${LOOKS[state.look - 1]?.name ?? "Look"} · my ${saved.length + 1}`;
    const next = [...saved, { id: Date.now(), name, state: cloneState(state) }];
    setSaved(next);
    storeSaved(next);
    notify(`Saved: ${name}`);
  };

  const deleteSaved = (id) => {
    const next = saved.filter((s) => s.id !== id);
    setSaved(next);
    storeSaved(next);
  };

  // Ctrl+Enter applies, B toggles before/after (when not typing).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); apply(); return; }
      if (e.target.tagName === "INPUT") return;
      if (e.key === "b" || e.key === "B" || e.code === "KeyB") setCompare((c) => !c);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [apply]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" />
          Makimood<span className="brand-sub">looks</span>
        </div>
        <label className="search">
          <svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2 17 17" /></svg>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a look…" spellCheck={false} />
        </label>
        <div className="spacer" />
        <button className="btn ghost" onClick={refreshFrame} disabled={loading} title="Grab the current frame from the composition">
          <svg viewBox="0 0 20 20" className={loading ? "spin" : ""}><path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3.2h-3.2" /></svg>
          <span className="lbl">Frame</span>
        </button>
        <button className={`btn ghost${compare ? " on" : ""}`} onClick={() => setCompare(!compare)} title="Before/after comparison (B)">
          <svg viewBox="0 0 20 20"><rect x="3" y="4" width="14" height="12" rx="2" /><path d="M10 4v12" /></svg>
          <span className="lbl">Before / after</span>
        </button>
        <button className="btn ghost secondary-action" onClick={resetAll} title="Reset manual settings, keep the look">Reset</button>
        <span className="sep secondary-action" />
        <button className="btn secondary-action" onClick={cancel} title="Restore settings from the effect">Cancel</button>
        <button className="btn primary" onClick={apply} title="Write to the effect (Ctrl+Enter)">
          <svg viewBox="0 0 20 20"><path d="M4.5 10.5 8.5 14.5 15.5 6" /></svg>
          <span className="lbl">Apply</span>
        </button>
        <span id="gear-slot" className="gear-slot" />
      </header>

      <main className="body">
        <LookLibrary
          thumbSource={thumbSource}
          current={state}
          saved={saved}
          query={query}
          onPick={(i) => update({ look: i + 1 })}
          onPickSaved={(s) => setState(cloneState(s.state))}
          onSave={saveCurrent}
          onDelete={deleteSaved}
        />
        <Viewer source={source} state={state} compare={compare} loading={loading} error={error} />
        <Inspector state={state} update={update} />
      </main>

      {!inAE && <div className="demo-badge">demo mode · opened outside After Effects</div>}
      {toast && <div key={toast.key} className={`toast${toast.isError ? " err" : ""}`}>{toast.text}</div>}
    </div>
  );
}
