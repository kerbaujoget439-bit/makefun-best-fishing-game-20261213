// Emberlight Pier — boot, fixed-step loop, canvas scaling, status line.
// Offline by construction: no fetch, no external assets, system serif only.

import { VIEW } from './config-species.js';
import { FishingWorld } from './fishing-world.js';
import { InputControls } from './input-controls.js';
import { render } from './pier-renderer.js';
import { stageShot } from './screenshot-scenes.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const world = new FishingWorld(shot ? 20261213 : (Date.now() % 2147483647));
if (shot) stageShot(shot, world);

const input = new InputControls(canvas, () => {
  if (!shot) world.reset(Date.now() % 2147483647);
});

let last = performance.now();
let accumulator = 0;
let lastStatus = '';

function frame(now) {
  const elapsed = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!shot) {
    accumulator += elapsed;
    const stepSize = 1 / 60;
    while (accumulator >= stepSize) {
      const frameInput = input.read();
      if (world.dayOver && frameInput.pressed) world.reset(Date.now() % 2147483647);
      world.step(stepSize, frameInput);
      accumulator -= stepSize;
    }
  }
  render(ctx, world);
  const line = `${world.phase}. Caught ${world.caught}. Coins ${world.coins}. ${world.message}`;
  if (line !== lastStatus) { status.textContent = line; lastStatus = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
