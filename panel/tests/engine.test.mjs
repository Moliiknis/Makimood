// Smoke tests for the preview engine: node tests/engine.test.mjs
import assert from "node:assert/strict";
import { DEFAULTS, LOOKS, PARAM_NAMES, cloneState, deserialize, render, serialize } from "../src/engine.js";

const W = 64, H = 64;
const src = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let i = 0; i < W * H; i++) {
  src.data.set([rnd() * 255, rnd() * 255, rnd() * 255, 255], i * 4);
}
const dst = () => ({ width: W, height: H, data: new Uint8ClampedArray(W * H * 4) });

// 1. Look "None" with neutral controls is an identity (within rounding).
{
  const out = dst();
  render(src, out, { ...cloneState(DEFAULTS), look: 1 });
  let maxDiff = 0;
  for (let i = 0; i < src.data.length; i++) maxDiff = Math.max(maxDiff, Math.abs(src.data[i] - out.data[i]));
  assert.ok(maxDiff <= 1, `identity drift ${maxDiff}`);
  console.log(`identity: max diff ${maxDiff}`);
}

// 2. Every look, plus wheels and curves, renders without NaN and actually changes the image.
for (let l = 1; l <= LOOKS.length; l++) {
  const state = cloneState(DEFAULTS);
  state.look = l;
  state.wheels = [[30, -20, 10], [-15, 25, 0], [10, 10, -20]];
  state.curves[0] = [5, 22, 50, 80, 95];
  state.curves[3] = [0, 30, 55, 75, 100];
  state.grain = 20;
  state.vignette = 30;
  const out = dst();
  render(src, out, state);
  let changed = 0;
  for (let i = 0; i < out.data.length; i++) {
    assert.ok(Number.isFinite(out.data[i]), `NaN in ${LOOKS[l - 1].name}`);
    if (out.data[i] !== src.data[i]) changed++;
  }
  assert.ok(changed > 0, `${LOOKS[l - 1].name} changed nothing`);
}
console.log(`looks: ${LOOKS.length} rendered OK`);

// 3. serialize -> deserialize round trip covers every effect param.
{
  const state = cloneState(DEFAULTS);
  state.look = 7; state.exposure = 0.75; state.shadowColor = [0.1, 0.2, 0.3];
  state.wheels[2] = [12.5, -40, 8]; state.curves[1] = [0, 20, 45, 80, 100];
  const text = serialize(state);
  assert.equal(text.split("\n").length, PARAM_NAMES.length);
  const back = deserialize(text);
  // Values are rounded on the wire (colours to 5 decimals), so compare with a tolerance.
  const near = (a, b) => (Array.isArray(a) ? a.every((v, i) => near(v, b[i])) : Math.abs(a - b) < 1e-4);
  for (const key of Object.keys(state)) assert.ok(near(back[key], state[key]), `mismatch in ${key}`);
  console.log(`params: ${PARAM_NAMES.length} round-trip OK`);
}
