// Emberlight Pier — deterministic ?shot= scenes for screenshots.
// Each scene sets the real world state a good moment of play produces and
// lets the normal renderer draw it; nothing is composited or edited.
//   cover — mid-reel: fish on the line at the surface, creel counted,
//           log + shop + goals all showing the day so far
//   cast  — full-power cast arcing over dawn water, ledger fresh
//   bite  — bobber plunged, strike window open, swimmers circling
//   dusk  — day-end summary over the lake, log full of the day's worth

import { LAKE, SPECIES, zoneForX } from './config-species.js';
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
    w.power = 0.92;
    w.say('Release to cast into the Deep Channel!', 9);
    w.time = 14;
    return;
  }
  if (name === 'bite') {
    // mid-day rain squall: bites come fast, the lake rings with rain
    stockLedger(w, [['trout', 2.1, 58], ['smelt', 1.2, 44], ['perch', 0.9, 16]], 148, 118, 128);
    w.tiers = { rod: 1, bait: 1, line: 0 };
    w.phase = PHASE.BITE;
    w.bobber.x = 664;
    w.bobber.y = LAKE.surfaceY + 9;
    w.zone = zoneForX(664);
    w.say('BITE! Strike now — SPACE or click! (perfect strike = +15%)', 9);
    w.time = 82;
    w.splash(664, LAKE.surfaceY, 0.8);
    return;
  }
  if (name === 'dusk') {
    stockLedger(w, [
      ['koi', 2.6, 225], ['pike', 3.9, 118], ['goby', 2.8, 124],
      ['trout', 2.3, 62], ['catfish', 4.4, 96], ['smelt', 1.2, 44], ['dace', 1.6, 38],
    ], 512, 707, 0);
    w.tiers = { rod: 2, bait: 1, line: 1 };
    w.perfectStrikes = 2;
    w.dayOver = true;
    w.phase = PHASE.AIM;
    w.time = 205;
    return;
  }
  // cover (default): the whole loop in one frame — golden hour, a perfect
  // strike, and the Paper Koi leaping clear of the Deep Channel
  stockLedger(w, [
    ['goby', 2.8, 124], ['pike', 3.9, 118], ['trout', 2.3, 62],
    ['catfish', 4.4, 96], ['smelt', 1.2, 44], ['dace', 1.6, 38], ['perch', 1.2, 20],
  ], 286, 512, 42);
  w.tiers = { rod: 1, bait: 1, line: 1 };
  w.streak = 3;
  w.perfectStrikes = 2;
  w.phase = PHASE.REELING;
  w.phaseTime = 4.2;
  const species = byId('koi');
  w.hook = {
    species, kg: 2.6, value: 225, perfect: true,
    x: 760, y: LAKE.surfaceY - 58,
    dist: 0.5, tension: 0.68, stamina: 0.5,
    runDir: 1, runTimer: 1, thrash: 2.1,
    leapT: 0.45, leapTimer: 3, leapArc: 0.97,
  };
  w.zone = zoneForX(760);
  w.bobber.x = 760;
  w.bobber.y = LAKE.surfaceY + 6;
  w.say('PERFECT STRIKE! The Paper Koi leaps — ease off while it is airborne!', 9);
  w.time = 168;
  w.splash(760, LAKE.surfaceY, 1.8);
  w.splash(712, LAKE.surfaceY, 0.9);
  w.splash(808, LAKE.surfaceY, 0.9);
  w.ripples.push({ x: 760, y: LAKE.surfaceY + 2, r: 34, life: 1.2 });
  w.ripples.push({ x: 760, y: LAKE.surfaceY + 2, r: 64, life: 1.0 });
}
