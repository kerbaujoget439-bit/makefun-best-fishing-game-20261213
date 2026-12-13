// Emberlight Pier — all drawing. One 1280x480 panorama: lake on the left,
// the day's ledger (counter, goals, catch log, shop) always on the right,
// so every frame shows the whole fishing loop at once.

import { DAY_SECONDS, LAKE, PIER, RARITY_COLOURS, RARITY_NAMES, SHOP, VIEW, ZONES } from './config-species.js';
import { PHASE } from './fishing-world.js';
import { clamp, lerp, makeRng } from './seeded-random.js';

const PANEL_X = 916;
const decor = makeRng(20261213);
const STARS = Array.from({ length: 70 }, () => ({ x: decor.range(0, 916), y: decor.range(6, 150), r: decor.range(0.6, 1.8) }));
const PINES = Array.from({ length: 26 }, (_, i) => ({ x: 18 + i * 36 + decor.range(-8, 8), h: decor.range(34, 74) }));
const WEEDS = Array.from({ length: 34 }, () => ({ x: decor.range(232, 908), h: decor.range(26, 92), sway: decor.range(0, 9) }));
const ROCKS = Array.from({ length: 16 }, () => ({ x: decor.range(240, 900), w: decor.range(18, 58), h: decor.range(8, 22) }));
const LILIES = Array.from({ length: 9 }, () => ({ x: decor.range(300, 890), y: decor.range(0, 14), r: decor.range(7, 15) }));

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(16,32,44,0.88)') {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

export function drawFish(ctx, species, x, y, length, dir, wiggle, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const h = length * (species.pattern === 'ribbon' ? 0.16 : species.pattern === 'plates' ? 0.34 : 0.42);
  const bend = Math.sin(wiggle) * length * 0.06;
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.lineTo(-length * 0.68, -h * 0.85 + bend);
  ctx.lineTo(-length * 0.62, bend * 0.4);
  ctx.lineTo(-length * 0.68, h * 0.85 + bend);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.quadraticCurveTo(length * 0.18, -h * 0.62, -length * 0.3, -h * 0.3 + bend * 0.5);
  ctx.quadraticCurveTo(-length * 0.5, 0, -length * 0.3, h * 0.3 + bend * 0.5);
  ctx.quadraticCurveTo(length * 0.18, h * 0.62, length * 0.5, 0);
  ctx.fill();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(length * 0.05, -h * 0.42);
  ctx.quadraticCurveTo(-length * 0.12, -h * 0.95, -length * 0.3, -h * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(length * 0.16, h * 0.22);
  ctx.quadraticCurveTo(length * 0.02, h * 0.72, -length * 0.14, h * 0.3);
  ctx.closePath(); ctx.fill();
  // patterns
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(length * 0.5, 0);
  ctx.quadraticCurveTo(length * 0.18, -h * 0.62, -length * 0.3, -h * 0.3);
  ctx.quadraticCurveTo(-length * 0.5, 0, -length * 0.3, h * 0.3);
  ctx.quadraticCurveTo(length * 0.18, h * 0.62, length * 0.5, 0);
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(30,40,30,0.35)';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(length * (0.28 - i * 0.17), -h / 2, length * 0.055, h);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(255,240,210,0.55)';
    const r = makeRng(species.id.length * 977);
    for (let i = 0; i < 16; i += 1) {
      ctx.beginPath();
      ctx.arc(r.range(-0.38, 0.4) * length, r.range(-0.3, 0.3) * h, length * 0.028, 0, 7);
      ctx.fill();
    }
  } else if (species.pattern === 'blotch') {
    ctx.fillStyle = species.fin;
    ctx.beginPath(); ctx.arc(length * 0.05, -h * 0.12, h * 0.34, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(-length * 0.3, h * 0.1, h * 0.24, 0, 7); ctx.fill();
  } else if (species.pattern === 'ember') {
    // glowing coals along the flank
    for (let i = 0; i < 9; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,122,60,0.95)' : 'rgba(255,190,90,0.95)';
      ctx.beginPath();
      ctx.arc(length * (0.32 - i * 0.085), Math.sin(i * 1.7) * h * 0.16, length * 0.032, 0, 7);
      ctx.fill();
    }
  } else if (species.pattern === 'frost') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 6; i += 1) ctx.fillRect(length * (0.3 - i * 0.13), -h / 2, length * 0.035, h);
    ctx.fillStyle = 'rgba(127,184,216,0.8)';
    ctx.beginPath(); ctx.arc(length * 0.1, -h * 0.18, length * 0.04, 0, 7); ctx.fill();
  } else if (species.pattern === 'ribbon') {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = Math.max(1.6, length * 0.03);
    ctx.beginPath();
    for (let i = 0; i <= 20; i += 1) {
      const px = length * (0.44 - i * 0.045);
      const py = Math.sin(i * 0.9 + wiggle) * h * 0.22;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (species.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(240,248,255,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(length * (0.34 - i * 0.15), -h * 0.4);
      ctx.lineTo(length * (0.28 - i * 0.15), h * 0.4);
      ctx.stroke();
    }
  }
  ctx.restore();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(length * 0.44, s * h * 0.12);
      ctx.quadraticCurveTo(length * 0.66, s * h * 0.3, length * 0.78, s * h * 0.08);
      ctx.stroke();
    }
  }
  // eye + gill
  ctx.fillStyle = '#10181f';
  ctx.beginPath(); ctx.arc(length * 0.33, -h * 0.1, Math.max(2, length * 0.035), 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(length * 0.345, -h * 0.14, Math.max(0.8, length * 0.014), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,24,31,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(length * 0.24, 0, h * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.restore();
}

function drawScene(ctx, w) {
  const dayT = 1 - w.dayLeft / DAY_SECONDS; // 0 dawn -> 1 dusk
  const sky = ctx.createLinearGradient(0, 0, 0, LAKE.surfaceY);
  sky.addColorStop(0, mix('#2c4a7c', '#1c2340', dayT));
  sky.addColorStop(0.55, mix('#e88ca0', '#7c4a72', dayT));
  sky.addColorStop(1, mix('#ffd9a0', '#e8763f', dayT));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_X, LAKE.surfaceY);
  // stars fade in toward dusk
  ctx.fillStyle = '#fff';
  for (const s of STARS) {
    ctx.globalAlpha = clamp(dayT * 1.4 - 0.25, 0, 0.85) * (0.5 + 0.5 * Math.sin(w.time * 2 + s.x));
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sun travels the arc
  const sunX = lerp(150, 790, dayT);
  const sunY = 196 - Math.sin(dayT * Math.PI) * 128;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  glow.addColorStop(0, 'rgba(255,214,140,0.85)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
  ctx.fillStyle = mix('#ffe9b8', '#ff9a4d', dayT);
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 7); ctx.fill();
  // far mountains + pine shore
  ctx.fillStyle = mix('#5a6f9e', '#33355e', dayT);
  ctx.beginPath();
  ctx.moveTo(0, LAKE.surfaceY);
  for (const [x, y] of [[0, 190], [130, 128], [260, 176], [400, 104], [540, 168], [670, 118], [800, 172], [916, 140], [916, 252]]) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#2e4a3e', '#1b2b33', dayT);
  ctx.fillRect(0, LAKE.surfaceY - 26, PANEL_X, 26);
  for (const p of PINES) {
    ctx.beginPath();
    ctx.moveTo(p.x, LAKE.surfaceY - 24 - p.h);
    ctx.lineTo(p.x - p.h * 0.26, LAKE.surfaceY - 22);
    ctx.lineTo(p.x + p.h * 0.26, LAKE.surfaceY - 22);
    ctx.closePath(); ctx.fill();
  }
  // water
  const water = ctx.createLinearGradient(0, LAKE.surfaceY, 0, VIEW.height);
  water.addColorStop(0, mix('#3f8ea6', '#2c4a72', dayT));
  water.addColorStop(0.35, mix('#256d86', '#1d3a5c', dayT));
  water.addColorStop(1, mix('#123c4e', '#0d2438', dayT));
  ctx.fillStyle = water;
  ctx.fillRect(0, LAKE.surfaceY, PANEL_X, VIEW.height - LAKE.surfaceY);
  // sun glitter path
  ctx.fillStyle = 'rgba(255,205,130,0.5)';
  const gr = makeRng(77);
  for (let i = 0; i < 46; i += 1) {
    const gy = LAKE.surfaceY + 6 + gr.next() * 120;
    const spread = 14 + (gy - LAKE.surfaceY) * 0.55;
    const gx = sunX + Math.sin(w.time * 1.7 + i * 2.3) * spread * 0.4 + gr.range(-spread, spread) * 0.4;
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(w.time * 2.2 + i));
    ctx.fillRect(gx, gy, gr.range(8, 30), 2);
  }
  ctx.globalAlpha = 1;
  // underwater: weeds, rocks, light rays
  ctx.fillStyle = 'rgba(190,235,255,0.06)';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    const rx = 300 + i * 140 + Math.sin(w.time * 0.4 + i) * 18;
    ctx.moveTo(rx, LAKE.surfaceY);
    ctx.lineTo(rx + 44, LAKE.surfaceY);
    ctx.lineTo(rx + 110, VIEW.height);
    ctx.lineTo(rx + 20, VIEW.height);
    ctx.closePath(); ctx.fill();
  }
  for (const rock of ROCKS) {
    ctx.fillStyle = 'rgba(24,44,52,0.85)';
    ctx.beginPath();
    ctx.ellipse(rock.x, LAKE.floorY + 8, rock.w / 2, rock.h, 0, Math.PI, 7);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(64,160,120,0.75)';
  ctx.lineWidth = 3;
  for (const weed of WEEDS) {
    ctx.beginPath();
    ctx.moveTo(weed.x, VIEW.height);
    ctx.quadraticCurveTo(
      weed.x + Math.sin(w.time * 1.3 + weed.sway) * 9, VIEW.height - weed.h * 0.6,
      weed.x + Math.sin(w.time * 1.3 + weed.sway + 1) * 14, VIEW.height - weed.h,
    );
    ctx.stroke();
  }
  // depth zones: where the cast lands decides what lives under the bobber
  const zoneBounds = [[248, ZONES[0].maxX], [ZONES[0].maxX, ZONES[1].maxX], [ZONES[1].maxX, PANEL_X]];
  ZONES.forEach((zone, i) => {
    const [zx0, zx1] = zoneBounds[i];
    const active = w.zone && w.zone.id === zone.id
      && ['waiting', 'bite', 'reeling'].includes(w.phase);
    if (active) {
      ctx.fillStyle = 'rgba(255,209,102,0.10)';
      ctx.fillRect(zx0, LAKE.surfaceY, zx1 - zx0, VIEW.height - LAKE.surfaceY);
    }
    if (i > 0) {
      ctx.strokeStyle = 'rgba(220,245,255,0.28)';
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(zx0, LAKE.surfaceY + 6); ctx.lineTo(zx0, VIEW.height - 8); ctx.stroke();
      ctx.setLineDash([]);
    }
    text(ctx, zone.label, (zx0 + zx1) / 2, LAKE.surfaceY + 17, 11.5,
      active ? '#ffd166' : 'rgba(205,232,245,0.62)', 'center', '700');
  });
  // swimming shadows (the lake is alive)
  for (const s of w.swimmers) {
    const y = LAKE.surfaceY + 30 + s.depth * (LAKE.floorY - LAKE.surfaceY - 46);
    drawFish(ctx, s.species, s.x, y + Math.sin(s.wobble) * 4, 44 * s.size + 18, s.dir, s.wobble * 2.2, 0.5);
  }
  // lily pads
  for (const l of LILIES) {
    ctx.fillStyle = 'rgba(52,128,84,0.9)';
    ctx.beginPath();
    ctx.ellipse(l.x, LAKE.surfaceY + 3 + l.y * 0.3 + Math.sin(w.time + l.x) * 1.2, l.r, l.r * 0.32, 0, 0.4, 6.6);
    ctx.fill();
  }
  // surface line + ripples
  ctx.strokeStyle = 'rgba(220,245,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= PANEL_X; x += 16) {
    const y = LAKE.surfaceY + Math.sin(w.time * 2 + x * 0.045) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  for (const r of w.ripples) {
    ctx.globalAlpha = clamp(r.life, 0, 1) * 0.7;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // rain squall: slanted streaks, dimmed light, rings all over the surface
  const rain = w.rain();
  if (rain > 0.03) {
    ctx.fillStyle = `rgba(24,38,58,${0.34 * rain})`;
    ctx.fillRect(0, 0, PANEL_X, LAKE.surfaceY);
    ctx.strokeStyle = `rgba(205,232,250,${0.55 * rain})`;
    ctx.lineWidth = 1.4;
    const rr = makeRng(4242);
    ctx.beginPath();
    for (let i = 0; i < 130; i += 1) {
      const rx = (rr.range(0, PANEL_X + 160) + w.time * 210) % (PANEL_X + 160) - 80;
      const ry = (rr.range(0, 300) + w.time * 560) % 300;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
    ctx.strokeStyle = `rgba(220,245,255,${0.5 * rain})`;
    for (let i = 0; i < 26; i += 1) {
      const rx = rr.range(250, 905);
      const phase = (w.time * 1.6 + i * 0.37) % 1;
      ctx.globalAlpha = (1 - phase) * 0.7 * rain;
      ctx.beginPath();
      ctx.ellipse(rx, LAKE.surfaceY + 3, 3 + phase * 13, (3 + phase * 13) * 0.26, 0, 0, 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawPierAndAngler(ctx, w) {
  // posts + deck
  ctx.fillStyle = '#4a3421';
  for (const x of [26, 96, 166, 222]) ctx.fillRect(x, PIER.deckY, 13, VIEW.height - PIER.deckY);
  ctx.fillStyle = 'rgba(20,40,50,0.35)';
  for (const x of [26, 96, 166, 222]) ctx.fillRect(x, LAKE.surfaceY, 13, VIEW.height - LAKE.surfaceY);
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(0, PIER.deckY - 12, 248, 13);
  ctx.fillStyle = '#8f6a42';
  for (let x = 4; x < 248; x += 31) ctx.fillRect(x, PIER.deckY - 12, 27, 4);
  // lantern + creel basket + bucket
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(232, PIER.deckY - 12); ctx.lineTo(232, PIER.deckY - 64); ctx.lineTo(248, PIER.deckY - 64); ctx.stroke();
  const flicker = 0.75 + 0.25 * Math.sin(w.time * 11);
  const lg = ctx.createRadialGradient(248, PIER.deckY - 50, 2, 248, PIER.deckY - 50, 46 * flicker);
  lg.addColorStop(0, 'rgba(255,190,90,0.8)');
  lg.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(200, PIER.deckY - 100, 96, 96);
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, 241, PIER.deckY - 60, 14, 19, 3); ctx.fill();
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2;
  roundRect(ctx, 241, PIER.deckY - 60, 14, 19, 3); ctx.stroke();
  ctx.fillStyle = '#a4743f';
  ctx.beginPath();
  ctx.moveTo(58, PIER.deckY - 12); ctx.lineTo(66, PIER.deckY - 40); ctx.lineTo(104, PIER.deckY - 40); ctx.lineTo(112, PIER.deckY - 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,0.7)';
  for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(62 + i * 3, PIER.deckY - 20 - i * 8); ctx.lineTo(108 - i * 3, PIER.deckY - 20 - i * 8); ctx.stroke(); }
  if (w.caught > 0) { // tails poking out of the creel: the counted catch, visible
    const last = w.log[0];
    drawFish(ctx, last.species, 84, PIER.deckY - 46, 46, 1, w.time * 6, 1);
    text(ctx, `x${w.caught}`, 118, PIER.deckY - 34, 17, '#ffd166', 'left', '700');
  }
  // angler: seated silhouette with hat and scarf
  const ax = PIER.anglerX;
  const ay = PIER.deckY - 12;
  const lean = w.phase === PHASE.REELING && w.hook ? w.hook.tension * 9 : w.power * 5;
  ctx.fillStyle = '#31435c';
  ctx.beginPath(); // legs dangling
  ctx.moveTo(ax - 4, ay - 26); ctx.lineTo(ax + 26, ay - 24); ctx.lineTo(ax + 30, ay + 16); ctx.lineTo(ax + 18, ay + 18); ctx.lineTo(ax + 12, ay - 12); ctx.lineTo(ax - 6, ay - 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8552f'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 16, ay - 24);
  ctx.quadraticCurveTo(ax - 20 + lean, ay - 66, ax - 2 + lean, ay - 78);
  ctx.quadraticCurveTo(ax + 18 + lean, ay - 74, ax + 16, ay - 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b48c'; // head
  ctx.beginPath(); ctx.arc(ax + 4 + lean, ay - 90, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#e0a83c'; // hat
  ctx.beginPath(); ctx.ellipse(ax + 4 + lean, ay - 99, 21, 5.5, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 4 + lean, ay - 100, 12, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#2e7d6b'; // scarf tail in the breeze
  ctx.beginPath();
  ctx.moveTo(ax - 6 + lean, ay - 80);
  ctx.quadraticCurveTo(ax - 30, ay - 76 + Math.sin(w.time * 3) * 4, ax - 40, ay - 62 + Math.sin(w.time * 3 + 1) * 5);
  ctx.lineTo(ax - 28, ay - 58);
  ctx.quadraticCurveTo(ax - 16, ay - 68, ax + 2 + lean, ay - 72);
  ctx.closePath(); ctx.fill();
  // arm to rod grip
  const tip = w.rodTip();
  const grip = { x: PIER.tipX - 6, y: PIER.deckY - 52 };
  ctx.strokeStyle = '#b8552f'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 12 + lean, ay - 66);
  ctx.quadraticCurveTo(ax + 34, ay - 58, grip.x, grip.y);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 5.5, 0, 7); ctx.fill();
  // rod, bent by power / tension
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 12);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 14, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.8)'; ctx.lineWidth = 1.4;
  for (let i = 1; i <= 3; i += 1) {
    const t = i / 3.4;
    ctx.beginPath();
    ctx.arc(lerp(grip.x, tip.x, t), lerp(grip.y, tip.y, t) - 10 * Math.sin(t * Math.PI), 3.4, 0, 7);
    ctx.stroke();
  }
  // reel spool spins while reeling
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath(); ctx.arc(grip.x + 3, grip.y + 9, 7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a5c1e'; ctx.lineWidth = 2;
  const spin = w.phase === PHASE.REELING ? w.time * 14 : 0.6;
  ctx.beginPath();
  ctx.moveTo(grip.x + 3, grip.y + 9);
  ctx.lineTo(grip.x + 3 + Math.cos(spin) * 6, grip.y + 9 + Math.sin(spin) * 6);
  ctx.stroke();
  return tip;
}

function drawLineAndFish(ctx, w, tip) {
  const showLine = w.phase !== PHASE.CAUGHT;
  if (showLine) {
    ctx.strokeStyle = 'rgba(240,248,255,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    if (w.phase === PHASE.REELING && w.hook) {
      const mouth = w.hook.x - (80 + w.hook.kg * 11) * 0.3;
      ctx.lineTo(mouth, w.hook.y - 4); // taut to the fish's mouth
    } else if (w.phase === PHASE.AIM || w.phase === PHASE.CHARGING) {
      ctx.quadraticCurveTo(tip.x + 30, tip.y + 34, w.bobber.x, w.bobber.y);
    } else {
      const sag = w.phase === PHASE.FLYING ? 6 : 26;
      ctx.quadraticCurveTo((tip.x + w.bobber.x) / 2, Math.min(tip.y, w.bobber.y) + sag, w.bobber.x, w.bobber.y);
    }
    ctx.stroke();
  }
  if (w.phase === PHASE.REELING && w.hook) {
    const h = w.hook;
    const len = 80 + h.kg * 11;
    const airborne = h.leapT > 0;
    if (airborne) {
      // splash crown where it burst out, droplets trailing the arc
      ctx.strokeStyle = 'rgba(225,246,255,0.85)';
      ctx.lineWidth = 2.4;
      for (const dx of [-44, -26, 0, 26, 44]) {
        ctx.beginPath();
        ctx.moveTo(h.x + dx, LAKE.surfaceY + 2);
        ctx.quadraticCurveTo(h.x + dx * 1.25, LAKE.surfaceY - 30 - Math.abs(dx) * -0.2, h.x + dx * 1.45, LAKE.surfaceY + 3);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(-0.42 * (h.leapArc || 0.6));
      ctx.translate(-h.x, -h.y);
      drawFish(ctx, h.species, h.x, h.y, len, -1, h.thrash * 2.4, 1);
      ctx.restore();
    } else {
      drawFish(ctx, h.species, h.x, h.y, len, -1, h.thrash * 2.4, 1);
    }
    // hook glint at the mouth
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath(); ctx.arc(h.x - len * 0.3, h.y - 3, 3.2, 0, 7); ctx.fill();
    if (h.perfect) {
      panel(ctx, h.x - 74, h.y - len * 0.42 - 34, 148, 24, 'rgba(84,52,8,0.88)');
      text(ctx, '★ PERFECT STRIKE +15%', h.x, h.y - len * 0.42 - 22, 12, '#ffd166', 'center', '700');
    }
  }
  // rising coin floaters after a landing
  for (const f of w.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    text(ctx, f.text, f.x, f.y, 20, '#ffd166', 'center', '800');
  }
  ctx.globalAlpha = 1;
  if (w.phase !== PHASE.CAUGHT && w.phase !== PHASE.REELING) {
    // bobber: red over white
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(w.bobber.x, w.bobber.y, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#d63c2f';
    ctx.beginPath(); ctx.arc(w.bobber.x, w.bobber.y, 6.5, Math.PI, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(w.bobber.x, w.bobber.y, 6.5, 0, 7); ctx.stroke();
  }
  if (w.phase === PHASE.BITE) {
    const pop = 1 + Math.sin(w.time * 18) * 0.12;
    ctx.save();
    ctx.translate(w.bobber.x, w.bobber.y - 44);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, '!', 0, 1, 26, '#7a3b00', 'center', '800');
    ctx.restore();
  }
  // splash particles
  ctx.fillStyle = 'rgba(225,246,255,0.9)';
  for (const p of w.splashes) {
    ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // aim guide while charging
  if (w.phase === PHASE.AIM || w.phase === PHASE.CHARGING) {
    ctx.fillStyle = 'rgba(255,240,200,0.75)';
    const speed = 330 + Math.max(w.power, 0.25) * 560;
    let px = tip.x; let py = tip.y;
    let vx = Math.cos(w.aimAngle) * speed; let vy = -Math.sin(w.aimAngle) * speed;
    for (let i = 0; i < 44; i += 1) {
      vy += 620 * 0.03; px += vx * 0.03; py += vy * 0.03;
      if (py > LAKE.surfaceY) break;
      if (i % 2 === 0) { ctx.beginPath(); ctx.arc(px, py, 3, 0, 7); ctx.fill(); }
    }
  }
}

function drawMeters(ctx, w) {
  if (w.phase === PHASE.CHARGING || (w.phase === PHASE.AIM && w.power > 0)) {
    panel(ctx, 300, 26, 300, 44);
    text(ctx, 'CAST POWER', 316, 48, 14, '#ffe9b8');
    roundRect(ctx, 420, 40, 164, 15, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    const grad = ctx.createLinearGradient(420, 0, 584, 0);
    grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.7, '#ffd166'); grad.addColorStop(1, '#e85d3f');
    roundRect(ctx, 420, 40, 164 * w.power, 15, 7);
    ctx.fillStyle = grad; ctx.fill();
  }
  if (w.phase === PHASE.REELING && w.hook) {
    const h = w.hook;
    panel(ctx, 286, 22, 356, 98);
    text(ctx, `${h.species.name}  ·  ${h.kg.toFixed(1)} kg  ·  ${h.value} coins`, 464, 40, 17, RARITY_COLOURS[h.species.rarity], 'center', '700');
    // tension bar with safe zone
    const safeTop = 0.78 + w.tiers.line * 0.055;
    roundRect(ctx, 306, 56, 316, 16, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    roundRect(ctx, 306 + 316 * 0.16, 56, 316 * (safeTop - 0.16), 16, 8);
    ctx.fillStyle = 'rgba(127,208,140,0.55)'; ctx.fill();
    roundRect(ctx, 306 + 316 * safeTop, 56, 316 * (1 - safeTop), 16, 8);
    ctx.fillStyle = 'rgba(232,93,63,0.65)'; ctx.fill();
    const tx = 306 + 316 * clamp(h.tension, 0, 1);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); // needle under the bar, clear of the title
    ctx.moveTo(tx, 74); ctx.lineTo(tx - 7, 86); ctx.lineTo(tx + 7, 86);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(tx - 1.6, 56, 3.2, 16);
    text(ctx, 'slack', 308, 94, 11, '#9fb6c4');
    text(ctx, h.leapT > 0 ? 'AIRBORNE — ease off!' : 'HOLD to reel · needle in the green', 464, 94, 12.5,
      h.leapT > 0 ? '#ffb37a' : '#ffe9b8', 'center', '700');
    text(ctx, 'snap!', 620, 94, 11, '#ff9a7a', 'right', '700');
    // distance-to-pier bar
    roundRect(ctx, 306, 106, 316, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    roundRect(ctx, 306, 106, 316 * (1 - h.dist), 8, 4);
    ctx.fillStyle = '#5db7e8'; ctx.fill();
  }
  if (w.phase === PHASE.CAUGHT && w.lastCatch) {
    const c = w.lastCatch;
    panel(ctx, 300, 30, 330, 104, 'rgba(20,44,34,0.92)');
    drawFish(ctx, c.species, 386, 74, 118, 1, w.time * 5, 1);
    text(ctx, c.species.name, 516, 56, 21, RARITY_COLOURS[c.species.rarity], 'center', '700');
    text(ctx, `${RARITY_NAMES[c.species.rarity]} · ${c.kg.toFixed(1)} kg`, 516, 80, 15, '#e8f2e4', 'center');
    text(ctx, `+${c.value} coins  ·  catch #${w.caught}`, 516, 104, 16, '#ffd166', 'center', '700');
  }
}

function drawLedger(ctx, w) {
  ctx.fillStyle = '#10202e';
  ctx.fillRect(PANEL_X, 0, VIEW.width - PANEL_X, VIEW.height);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(PANEL_X, 0, 3, VIEW.height);
  const x = PANEL_X + 18;
  const width = VIEW.width - PANEL_X - 36;
  text(ctx, 'EMBERLIGHT PIER', x + width / 2, 26, 23, '#ffd166', 'center', '700');
  text(ctx, 'one dawn · one creel · one legend', x + width / 2, 48, 12.5, '#9fb6c4', 'center', '400');
  // day clock
  const dayT = 1 - w.dayLeft / DAY_SECONDS;
  roundRect(ctx, x, 62, width, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fill();
  const dg = ctx.createLinearGradient(x, 0, x + width, 0);
  dg.addColorStop(0, '#ffd9a0'); dg.addColorStop(0.6, '#e88ca0'); dg.addColorStop(1, '#5a4a8c');
  roundRect(ctx, x, 62, width * clamp(dayT, 0.02, 1), 13, 6);
  ctx.fillStyle = dg; ctx.fill();
  const mins = Math.floor(w.dayLeft / 60);
  const secs = Math.floor(w.dayLeft % 60);
  text(ctx, w.dayOver ? 'DUSK — day over' : `Daylight ${mins}:${String(secs).padStart(2, '0')}`, x, 90, 14, '#ffe9b8');
  if (!w.dayOver && w.rain() > 0.4) text(ctx, '🌧 RAIN SQUALL', x + width, 90, 13.5, '#9fd4f2', 'right', '700');
  else if (!w.dayOver && w.dayLeft <= 45) text(ctx, '✨ GOLDEN HOUR', x + width, 90, 13.5, '#ffd166', 'right', '700');
  else text(ctx, '☀→☾', x + width, 90, 14, '#9fb6c4', 'right');
  // counters
  panel(ctx, x, 104, width, 52, 'rgba(255,209,102,0.10)');
  text(ctx, `🐟 Caught  ${w.caught}`, x + 14, 122, 18, '#eaf6ff', 'left', '700');
  text(ctx, `🪙 ${w.coins}`, x + width - 14, 122, 18, '#ffd166', 'right', '700');
  text(ctx, `Earned today ${w.earned} coins · best ${w.bestKg ? `${w.bestKg.toFixed(1)} kg` : '—'}`, x + 14, 144, 13, '#b9cdd9');
  if (w.streak >= 2) text(ctx, `🔥 streak x${w.streak} (+${Math.min(w.streak, 5) * 10}%)`, x + width, 172, 13, '#ffb37a', 'right', '700');
  // goals
  let y = 172;
  text(ctx, "TODAY'S GOALS", x, y, 13, '#ffd166', 'left', '700');
  y += 18;
  for (const g of w.goalsMet()) {
    text(ctx, g.done ? '✓' : '○', x + 2, y, 15, g.done ? '#7fd08c' : '#9fb6c4', 'left', '700');
    text(ctx, g.label, x + 22, y, 13.5, g.done ? '#7fd08c' : '#dbe9f2');
    text(ctx, `${g.progress}/${g.target}`, x + width, y, 13, '#9fb6c4', 'right');
    y += 19;
  }
  // catch log
  y += 6;
  text(ctx, 'CATCH LOG — what the day was worth', x, y, 13, '#ffd166', 'left', '700');
  y += 17;
  if (w.log.length === 0) {
    text(ctx, 'No fish yet. The lake is waiting…', x + 2, y, 13.5, '#9fb6c4');
    y += 19;
  }
  for (const entry of w.log.slice(0, 5)) {
    drawFish(ctx, entry.species, x + 19, y, 36, 1, w.time * 4 + entry.kg, 1);
    text(ctx, entry.species.name, x + 50, y, 13.5, RARITY_COLOURS[entry.species.rarity]);
    text(ctx, `${entry.kg.toFixed(1)}kg · ${entry.value}🪙`, x + width, y, 13, '#ffe9b8', 'right');
    y += 21;
  }
  // shop
  y = 370;
  text(ctx, 'PIER SHOP — press 1 / 2 / 3 or click', x, y, 13, '#ffd166', 'left', '700');
  y += 13;
  for (const item of SHOP) {
    const tier = w.tiers[item.id];
    const maxed = tier >= item.tiers.length - 1;
    const cost = maxed ? null : item.costs[tier + 1];
    const afford = !maxed && w.coins >= cost;
    panel(ctx, x, y, width, 26, afford ? 'rgba(127,208,140,0.16)' : 'rgba(255,255,255,0.05)');
    text(ctx, `[${item.key}] ${maxed ? item.tiers[tier] : `${item.tiers[tier]} → ${item.tiers[tier + 1]}`}`, x + 10, y + 13.5, 13, afford ? '#c9f2d2' : '#dbe9f2');
    text(ctx, maxed ? 'MAX' : `${cost}🪙`, x + width - 10, y + 13.5, 13, afford ? '#ffd166' : '#8fa5b3', 'right', '700');
    y += 29;
  }
  if (w.shopFlash) text(ctx, w.shopFlash, x + width / 2, 473, 11.5, '#ffd166', 'center');
}

function drawHintAndEnd(ctx, w) {
  panel(ctx, 14, VIEW.height - 40, 700, 30, 'rgba(10,24,34,0.78)');
  const hint = w.messageTimer > 0 ? w.message
    : 'Mouse aims · hold SPACE/click to charge, release to cast · strike on the plunge · hold to reel, ease in the red · 1/2/3 shop · R new day';
  text(ctx, hint, 28, VIEW.height - 25, 14.5, '#ffe9b8');
  if (w.dayOver) {
    ctx.fillStyle = 'rgba(8,14,28,0.62)';
    ctx.fillRect(0, 0, PANEL_X, VIEW.height);
    const s = w.daySummary();
    panel(ctx, 196, 40, 524, 388, 'rgba(16,32,52,0.96)');
    text(ctx, '🌅  THE DAY AT EMBERLIGHT PIER', 458, 84, 24, '#ffd166', 'center', '700');
    text(ctx, s.verdict, 458, 114, 16, '#eaf6ff', 'center', '400');
    const rows = [
      ['Fish landed', `${s.caught}`],
      ['Coins earned today', `${s.earned} 🪙`],
      ['Coins in pocket', `${s.coins} 🪙`],
      ['Biggest catch', s.bestKg ? `${s.bestName} · ${s.bestKg.toFixed(1)} kg` : '—'],
      ['Species in the creel', `${s.speciesSeen} / ${s.speciesTotal}`],
      ['Perfect strikes', `${s.perfectStrikes}`],
      ['Goals complete', `${s.goalsDone} / ${s.goals.length}`],
    ];
    let y = 150;
    for (const [label, value] of rows) {
      text(ctx, label, 268, y, 16.5, '#b9cdd9');
      text(ctx, value, 648, y, 16.5, '#ffd166', 'right', '700');
      y += 29;
    }
    const goalLine = s.goals.map((g) => `${g.done ? '✓' : '○'} ${g.label}`).join('   ·   ');
    text(ctx, goalLine, 458, y + 8, 13.5, '#9fb6c4', 'center');
    text(ctx, 'Press R or click to fish a new dawn', 458, 402, 16, '#ffe9b8', 'center', '700');
  }
}

export function render(ctx, w) {
  drawScene(ctx, w);
  const tip = drawPierAndAngler(ctx, w);
  drawLineAndFish(ctx, w, tip);
  drawMeters(ctx, w);
  drawLedger(ctx, w);
  drawHintAndEnd(ctx, w);
}
