// Emberlight Pier — deterministic ?shot= scenes for screenshots.
// Each scene sets the real world state a good moment of play produces and
// lets the normal renderer draw it; nothing is composited or edited.
//   cover — mid-reel: fish on the line at the surface, creel counted,
//           log + shop + goals all showing the day so far
//   cast  — full-power cast arcing over dawn water, ledger fresh
//   bite  — bobber plunged, strike window open, swimmers circling
//   dusk  — day-end summary over the lake, log full of the day's worth

import { LAKE, SPECIES } from './config-species.js';
import { PHASE } from './fishing-world.js';

const byId = (id) => SPECIES.find((s) => s.id === id);

function stockLedger(w, entries, coins, earned, dayLeft) {
  w.log = entries.map(([id, kg, value]) => ({ species: byId(id), kg, value }));
  w.caught = entries.length;
  w.coins = coins;
  w.earned = earned;
  w.rarePlus = entries.filter(([id]) => byId(id).rarity >= 2).length;
  w.bestKg = Math.max(...entries.map(([, kg]) => kg));
  w.dayLeft = dayLeft;
}

export function stageShot(name, w) {
  w.reset(20261213);
  if (name === 'cast') {
    stockLedger(w, [['perch', 1.1, 18], ['minnow', 0.4, 8]], 66, 26, 196);
    w.phase = PHASE.CHARGING;
    w.aimAngle = 0.72;
    w.power = 0.86;
    w.say('Release to cast into the deep water!', 9);
    w.time = 14;
    return;
  }
  if (name === 'bite') {
    stockLedger(w, [['trout', 2.1, 58], ['dace', 1.4, 34], ['perch', 0.9, 16]], 148, 108, 158);
    w.tiers = { rod: 1, bait: 1, line: 0 };
    w.phase = PHASE.BITE;
    w.bobber.x = 664;
    w.bobber.y = LAKE.surfaceY + 9;
    w.say('BITE! Strike now — SPACE or click!', 9);
    w.time = 31;
    w.splash(664, LAKE.surfaceY, 0.8);
    return;
  }
  if (name === 'dusk') {
    stockLedger(w, [
      ['koi', 2.6, 196], ['pike', 3.9, 118], ['trout', 2.3, 62],
      ['catfish', 4.4, 96], ['dace', 1.6, 38],
    ], 512, 510, 0);
    w.tiers = { rod: 2, bait: 1, line: 1 };
    w.dayOver = true;
    w.phase = PHASE.AIM;
    w.time = 205;
    return;
  }
  // cover (default): the whole loop in one frame
  stockLedger(w, [
    ['pike', 3.9, 118], ['trout', 2.3, 62], ['catfish', 4.4, 96],
    ['dace', 1.6, 38], ['perch', 1.2, 20], ['minnow', 0.4, 8], ['perch', 0.8, 14],
  ], 286, 356, 96);
  w.tiers = { rod: 1, bait: 1, line: 1 };
  w.streak = 3;
  w.phase = PHASE.REELING;
  w.phaseTime = 4.2;
  const species = byId('koi');
  w.hook = {
    species, kg: 2.6, value: 196,
    x: 548, y: LAKE.surfaceY + 30,
    dist: 0.44, tension: 0.63, stamina: 0.55,
    runDir: 1, runTimer: 1, thrash: 2.1,
  };
  w.bobber.x = 548;
  w.bobber.y = LAKE.surfaceY + 6;
  w.say('A Paper Koi on the line! Hold to reel — keep the needle in the green', 9);
  w.time = 118;
  w.splash(548, LAKE.surfaceY, 1.3);
  w.splash(512, LAKE.surfaceY, 0.7);
  w.ripples.push({ x: 548, y: LAKE.surfaceY + 2, r: 30, life: 1.2 });
  w.ripples.push({ x: 548, y: LAKE.surfaceY + 2, r: 58, life: 1.0 });
}
