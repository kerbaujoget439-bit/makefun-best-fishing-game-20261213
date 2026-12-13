// Emberlight Pier — keyboard + mouse. Hold = charge/reel, a fresh press =
// strike. Shop rows are clickable; 1/2/3 buy too. R starts a new dawn.

import { VIEW } from './config-species.js';

const SHOP_ROWS = [ // must match pier-renderer ledger geometry
  { id: 'rod', y0: 386, y1: 413 },
  { id: 'bait', y0: 417, y1: 444 },
  { id: 'line', y0: 448, y1: 475 },
];

export class InputControls {
  constructor(canvas, onRestart) {
    this.hold = false;
    this.pressed = false;
    this.aimX = null;
    this.aimY = null;
    this.buyId = null;
    this.muteToggle = false;
    this.onRestart = onRestart;
    canvas.addEventListener('pointermove', (e) => this.locate(canvas, e));
    canvas.addEventListener('pointerdown', (e) => {
      this.locate(canvas, e);
      const row = SHOP_ROWS.find((r) => this.aimX > 916 && this.aimY >= r.y0 && this.aimY <= r.y1);
      if (row) { this.buyId = row.id; return; }
      this.hold = true;
      this.pressed = true;
    });
    window.addEventListener('pointerup', () => { this.hold = false; });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Space') { this.hold = true; this.pressed = true; e.preventDefault(); }
      if (e.key === '1') this.buyId = 'rod';
      if (e.key === '2') this.buyId = 'bait';
      if (e.key === '3') this.buyId = 'line';
      if (e.key === 'r' || e.key === 'R') this.onRestart();
      if (e.key === 'm' || e.key === 'M') this.muteToggle = true;
      if (e.key === 'ArrowUp') this.aimY = (this.aimY ?? 160) - 24;
      if (e.key === 'ArrowDown') this.aimY = (this.aimY ?? 160) + 24;
      if (e.key === 'ArrowLeft') this.aimX = (this.aimX ?? 620) - 36;
      if (e.key === 'ArrowRight') this.aimX = (this.aimX ?? 620) + 36;
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.hold = false;
    });
  }

  locate(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    this.aimX = ((e.clientX - rect.left) / rect.width) * VIEW.width;
    this.aimY = ((e.clientY - rect.top) / rect.height) * VIEW.height;
  }

  // One frame's input; edge-triggered fields clear after reading.
  read() {
    const frame = {
      hold: this.hold, pressed: this.pressed,
      aimX: this.aimX, aimY: this.aimY, buyId: this.buyId, muteToggle: this.muteToggle,
    };
    this.pressed = false;
    this.buyId = null;
    this.muteToggle = false;
    return frame;
  }
}
