import { CURVE_X, DEFAULTS, LOOKS, WHEEL_NAMES } from "../engine.js";
import ColorWheel from "./ColorWheel.jsx";
import CurveEditor from "./CurveEditor.jsx";
import Section from "./Section.jsx";
import Slider from "./Slider.jsx";

const WHEEL_LABELS = { Shadows: "Shadows", Midtones: "Midtones", Highlights: "Highlights" };

const toHex = (rgb) => "#" + rgb.map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");
const fromHex = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

const differs = (state, keys) => keys.some((k) => JSON.stringify(state[k]) !== JSON.stringify(DEFAULTS[k]));
// The CEP browser may predate structuredClone.
const copy = (v) => JSON.parse(JSON.stringify(v));

export default function Inspector({ state, update }) {
  const set = (key) => (v) => update({ [key]: v });
  const reset = (keys) => () => update(Object.fromEntries(keys.map((k) => [k, copy(DEFAULTS[k])])));

  const LIGHT = ["exposure", "contrast", "saturation", "temperature", "tint", "rolloff"];
  const TONE = ["shadowColor", "shadowAmount", "highColor", "highAmount"];
  const FILM = ["fade", "vignette", "vignetteSize", "vignetteSoftness", "grain"];
  const wheelsDirty = state.wheels.some((w) => w.some((v) => Math.abs(v) > 0.05));
  const curvesDirty = state.curves.some((c) => c.some((v, k) => Math.abs(v - CURVE_X[k]) > 0.05));

  return (
    <aside className="inspector">
      <Section title="Look">
        <div className="param">
          <div className="param-row">
            <span className="param-twirl" />
            <span className="param-label">Look</span>
            <select className="ae-select look-select" value={state.look} onChange={(e) => update({ look: +e.target.value })}>
              {LOOKS.map((l, i) => <option key={l.name} value={i + 1}>{l.name}</option>)}
            </select>
          </div>
        </div>
        <Slider label="Strength" value={state.strength} min={0} max={200} def={100} unit="%" digits={0} step={1}
                onChange={set("strength")} />
      </Section>

      <div className="advanced">
      <Section title="Color wheels" dirty={wheelsDirty}
               onReset={() => update({ wheels: copy(DEFAULTS.wheels) })}>
        <div className="wheels">
          {WHEEL_NAMES.map((name, r) => (
            <ColorWheel key={name} label={WHEEL_LABELS[name]} value={state.wheels[r]}
                        onChange={(v) => update({ wheels: state.wheels.map((w, i) => (i === r ? v : w)) })} />
          ))}
        </div>
      </Section>

      <Section title="Curves" dirty={curvesDirty}
               onReset={() => update({ curves: copy(DEFAULTS.curves) })}>
        <CurveEditor curves={state.curves} onChange={set("curves")} />
      </Section>

      <Section title="Light and color" dirty={differs(state, LIGHT)} onReset={reset(LIGHT)}>
        <Slider label="Exposure" value={state.exposure} min={-3} max={3} def={0} step={0.01} digits={2} onChange={set("exposure")} />
        <Slider label="Contrast" value={state.contrast} min={0} max={200} def={100} step={1} digits={0} unit="%" onChange={set("contrast")} />
        <Slider label="Saturation" value={state.saturation} min={0} max={200} def={100} step={1} digits={0} unit="%" onChange={set("saturation")} />
        <Slider label="Temperature" value={state.temperature} min={-100} max={100} def={0} step={1} digits={0}
                track="linear-gradient(90deg,#3d7bff,#9aa3b5 50%,#ff9a3d)" onChange={set("temperature")} />
        <Slider label="Tint" value={state.tint} min={-100} max={100} def={0} step={1} digits={0}
                track="linear-gradient(90deg,#3ddc84,#9aa3b5 50%,#e04fd8)" onChange={set("tint")} />
        <Slider label="Highlight rolloff" value={state.rolloff} min={0} max={100} def={0} step={1} digits={0} unit="%" onChange={set("rolloff")} />
      </Section>

      <Section title="Toning" dirty={differs(state, TONE)} onReset={reset(TONE)} defaultOpen={false}>
        <div className="tone-row">
          <input type="color" value={toHex(state.shadowColor)} onChange={(e) => update({ shadowColor: fromHex(e.target.value) })} />
          <Slider label="Shadows" value={state.shadowAmount} min={0} max={100} def={0} step={1} digits={0} unit="%" onChange={set("shadowAmount")} />
        </div>
        <div className="tone-row">
          <input type="color" value={toHex(state.highColor)} onChange={(e) => update({ highColor: fromHex(e.target.value) })} />
          <Slider label="Highlights" value={state.highAmount} min={0} max={100} def={0} step={1} digits={0} unit="%" onChange={set("highAmount")} />
        </div>
      </Section>

      <Section title="Film" dirty={differs(state, FILM)} onReset={reset(FILM)} defaultOpen={false}>
        <Slider label="Fade" value={state.fade} min={0} max={100} def={0} step={1} digits={0} unit="%" onChange={set("fade")} />
        <Slider label="Vignette" value={state.vignette} min={-100} max={100} def={0} step={1} digits={0} unit="%" onChange={set("vignette")} />
        <Slider label="Vignette size" value={state.vignetteSize} min={10} max={200} def={100} step={1} digits={0} unit="%" onChange={set("vignetteSize")} />
        <Slider label="Vignette softness" value={state.vignetteSoftness} min={1} max={100} def={50} step={1} digits={0} unit="%" onChange={set("vignetteSoftness")} />
        <Slider label="Grain" value={state.grain} min={0} max={100} def={0} step={1} digits={0} unit="%" onChange={set("grain")} />
      </Section>
      </div>
    </aside>
  );
}
