// Emberlight Pier — the fishing day itself: cast, wait, strike, reel, log, shop.
// Pure state + step(dt, input); the renderer only reads. Phases:
//   aim -> charging -> flying -> waiting -> bite -> reeling -> caught -> aim
//   (day end overlays everything once the clock runs out)

import { DAY_SECONDS, GOALS, GOLDEN_HOUR_SECONDS, LAKE, PERFECT_STRIKE_BONUS, PERFECT_STRIKE_SECONDS, PIER, SHOP, SPECIES, SQUALL, STREAK_MAX, STREAK_STEP, fishValue, speciesWeights, zoneForX } from './config-species.js';
import { clamp, makeRng } from './seeded-random.js';

export const PHASE = {
  AIM: 'aim', CHARGING: 'charging', FLYING: 'flying', WAITING: 'waiting',
  BITE: 'bite', REELING: 'reeling', CAUGHT: 'caught', ESCAPED: 'escaped',
};

export class FishingWorld {
  constructor(seed = 1) {
    this.reset(seed);
  }

  reset(seed = 1) {
    this.rng = makeRng(seed);
    this.time = 0;
    this.dayLeft = DAY_SECONDS;
    this.dayOver = false;
    this.phase = PHASE.AIM;
    this.phaseTime = 0;
    this.coins = 40;
    this.earned = 0;
    this.caught = 0;
    this.rarePlus = 0;
    this.bestKg = 0;
    this.log = [];            // newest first: {species, kg, value}
    this.tiers = { rod: 0, bait: 0, line: 0 };
    this.aimAngle = -0.62;    // radians above horizontal
    this.power = 0;
    this.bobber = { x: PIER.tipX + 46, y: PIER.deckY - 58, vx: 0, vy: 0 };
    this.hook = null;         // {species, kg, value, x, y, dist, tension, stamina, runDir, runTimer}
    this.biteTimer = 0;
    this.biteWindow = 0;
    this.lastCatch = null;
    this.message = 'Hold SPACE or mouse to charge your cast';
    this.messageTimer = 6;
    this.splashes = [];
    this.ripples = [];
    this.swimmers = [];
    for (let i = 0; i < 14; i += 1) this.swimmers.push(this.newSwimmer(true));
    this.shopFlash = '';
    this.streak = 0;
    this.zone = null;          // where the current cast landed (ZONES entry)
    this.perfectStrikes = 0;
    this.leapsSeen = 0;
    this.floaters = [];        // rising "+coins" texts after a landing
    this.squallAnnounced = false;
    this.events = []; // sound cues drained by main.js: cast|splash|bite|catch|snap|buy
  }

  // 0 = clear, 1 = full rain squall; eases in and out over ~6 seconds.
  rain() {
    const t = DAY_SECONDS - this.dayLeft;
    if (t < SQUALL[0] || t > SQUALL[1]) return 0;
    return clamp(Math.min(t - SQUALL[0], SQUALL[1] - t) / 6, 0, 1);
  }

  newSwimmer(anywhere = false) {
    const s = SPECIES[this.rng.int(0, 7)];
    return {
      species: s,
      x: anywhere ? this.rng.range(260, 900) : (this.rng.next() < 0.5 ? 240 : 905),
      depth: clamp(s.depth + this.rng.range(-0.12, 0.12), 0.05, 0.97),
      dir: this.rng.next() < 0.5 ? -1 : 1,
      speed: this.rng.range(9, 26),
      wobble: this.rng.range(0, Math.PI * 2),
      size: this.rng.range(0.5, 1.15),
    };
  }

  rodTip() {
    const bend = this.phase === PHASE.REELING && this.hook ? this.hook.tension * 26 : this.power * 10;
    return { x: PIER.tipX + 52 - bend * 0.4, y: PIER.deckY - 96 + bend };
  }

  say(text, seconds = 3.2) {
    this.message = text;
    this.messageTimer = seconds;
  }

  splash(x, y, strength = 1) {
    for (let i = 0; i < 14 * strength; i += 1) {
      this.splashes.push({
        x, y, vx: this.rng.range(-70, 70) * strength,
        vy: this.rng.range(-190, -60) * strength, life: this.rng.range(0.35, 0.8),
      });
    }
    this.ripples.push({ x, y: LAKE.surfaceY + 2, r: 4, life: 1.4 });
  }

  buy(id) {
    const item = SHOP.find((s) => s.id === id);
    const tier = this.tiers[id];
    if (tier >= item.tiers.length - 1) { this.shopFlash = `${item.name} is already the best`; return false; }
    const cost = item.costs[tier + 1];
    if (this.coins < cost) { this.shopFlash = `Need ${cost} coins for ${item.tiers[tier + 1]}`; return false; }
    this.coins -= cost;
    this.tiers[id] += 1;
    this.shopFlash = `Bought ${item.tiers[tier + 1]}!`;
    this.events.push('buy');
    this.say(this.shopFlash);
    return true;
  }

  goalsMet() {
    return GOALS.map((g) => ({ ...g, done: this[g.metric] >= g.target, progress: Math.min(this[g.metric], g.target) }));
  }

  // input: {hold, pressed, aimX, aimY, buyId}
  step(dt, input) {
    this.time += dt;
    this.phaseTime += dt;
    this.messageTimer = Math.max(0, this.messageTimer - dt);
    if (!this.dayOver) {
      this.dayLeft -= dt;
      if (this.dayLeft <= 0) {
        this.dayLeft = 0;
        this.dayOver = true;
        this.say('Dusk falls on Emberlight Pier', 8);
      }
    }
    if (input.buyId) this.buy(input.buyId);
    if (!this.squallAnnounced && this.rain() > 0.4) {
      this.squallAnnounced = true;
      this.say('A rain squall crosses the lake — fish feed in the rain!', 3.4);
    }
    this.stepAmbient(dt);
    if (this.dayOver) return;

    const tip = this.rodTip();
    switch (this.phase) {
      case PHASE.AIM: {
        if (input.aimX !== null) {
          const dx = input.aimX - tip.x;
          const dy = tip.y - input.aimY;
          this.aimAngle = clamp(Math.atan2(Math.max(dy, 6), Math.max(dx, 30)), 0.18, 1.15);
        }
        this.bobber.x = tip.x + Math.cos(this.aimAngle) * 8;
        this.bobber.y = tip.y - Math.sin(this.aimAngle) * 8;
        if (input.hold) { this.phase = PHASE.CHARGING; this.phaseTime = 0; this.power = 0; }
        break;
      }
      case PHASE.CHARGING: {
        this.power = clamp(this.power + dt * 0.85, 0, 1);
        this.bobber.x = tip.x + Math.cos(this.aimAngle) * 8;
        this.bobber.y = tip.y - Math.sin(this.aimAngle) * 8;
        if (!input.hold) {
          const speed = 330 + this.power * 560;
          this.bobber.vx = Math.cos(this.aimAngle) * speed;
          this.bobber.vy = -Math.sin(this.aimAngle) * speed;
          this.phase = PHASE.FLYING;
          this.events.push('cast');
          this.phaseTime = 0;
          this.say(this.power > 0.82 ? 'A mighty cast — deep water!' : 'Cast away…', 1.6);
        }
        break;
      }
      case PHASE.FLYING: {
        this.bobber.vy += 620 * dt;
        this.bobber.x += this.bobber.vx * dt;
        this.bobber.y += this.bobber.vy * dt;
        if (this.bobber.y >= LAKE.surfaceY && this.bobber.vy > 0) {
          this.bobber.y = LAKE.surfaceY;
          this.bobber.x = clamp(this.bobber.x, 250, 905);
          this.splash(this.bobber.x, LAKE.surfaceY, 0.8);
          this.zone = zoneForX(this.bobber.x);
          // Rain makes fish bold: bites come roughly twice as fast.
          this.biteTimer = this.rng.range(1.6, 4.6) * (1 - this.tiers.bait * 0.16) * (1 - this.rain() * 0.45);
          this.phase = PHASE.WAITING;
          this.phaseTime = 0;
          this.say(`Splashdown in ${this.zone.name} — ${this.zone.blurb}. Strike on the plunge!`, 2.6);
        }
        break;
      }
      case PHASE.WAITING: {
        this.bobber.y = LAKE.surfaceY + Math.sin(this.time * 2.4) * 2.2;
        if (this.rng.next() < dt * 0.7) this.ripples.push({ x: this.bobber.x + this.rng.range(-26, 26), y: LAKE.surfaceY + 2, r: 3, life: 1.1 });
        this.biteTimer -= dt;
        if (input.pressed) { // struck at nothing: scare the fish, recast
          this.say('Too soon — nothing there. Cast again.', 2.2);
          this.phase = PHASE.AIM; this.phaseTime = 0; this.power = 0;
        } else if (this.biteTimer <= 0) {
          this.phase = PHASE.BITE;
          this.phaseTime = 0;
          this.biteWindow = 0.85;
          this.splash(this.bobber.x, LAKE.surfaceY, 0.55);
          this.events.push('bite');
          this.say('BITE! Strike now — SPACE or click!', 1.2);
        }
        break;
      }
      case PHASE.BITE: {
        this.bobber.y = LAKE.surfaceY + 9 + Math.sin(this.time * 26) * 2;
        this.biteWindow -= dt;
        if (input.pressed) this.hookFish(this.phaseTime <= PERFECT_STRIKE_SECONDS);
        else if (this.biteWindow <= 0) {
          this.say('It slipped the hook… cast again.', 2.4);
          this.phase = PHASE.AIM; this.phaseTime = 0; this.power = 0;
        }
        break;
      }
      case PHASE.REELING: this.stepReel(dt, input); break;
      case PHASE.CAUGHT:
      case PHASE.ESCAPED: {
        if (this.phaseTime > 2.6 || input.pressed) {
          this.phase = PHASE.AIM; this.phaseTime = 0; this.power = 0; this.hook = null;
          if (!this.dayOver) this.say('Hold SPACE or mouse to charge your cast', 3);
        }
        break;
      }
      default: break;
    }
  }

  hookFish(perfect = false) {
    const golden = this.dayLeft <= GOLDEN_HOUR_SECONDS ? 1 : 0;
    const squall = this.rain() > 0.4 ? 1 : 0;
    const weights = speciesWeights(
      this.tiers.bait + golden + squall,
      this.zone ? this.zone.depth : 0.5,
    );
    const species = SPECIES[this.rng.pickWeighted(weights)];
    const kg = Math.round((species.minKg + this.rng.bell() * (species.maxKg - species.minKg)) * 10) / 10;
    const value = Math.round(fishValue(species, kg) * (perfect ? 1 + PERFECT_STRIKE_BONUS : 1));
    if (perfect) this.perfectStrikes += 1;
    this.hook = {
      species, kg, value, perfect,
      x: this.bobber.x, y: LAKE.surfaceY + 46 + species.depth * 110,
      dist: clamp((this.bobber.x - PIER.tipX) / 700, 0.25, 1),
      tension: 0.42, stamina: perfect ? 0.78 : 1, runDir: 1, runTimer: 0,
      thrash: this.rng.range(0, 9),
      leapT: 0, leapTimer: this.rng.range(1.4, 2.8), // strong fish jump
    };
    this.phase = PHASE.REELING;
    this.phaseTime = 0;
    this.splash(this.bobber.x, LAKE.surfaceY, perfect ? 1.6 : 1.1);
    this.say(perfect
      ? `PERFECT STRIKE! +15% — a ${species.name} on the line!`
      : `Hooked something ${species.rarity >= 2 ? 'BIG' : 'lively'}! Hold to reel, ease off in the red!`, 2.6);
  }

  stepReel(dt, input) {
    const h = this.hook;
    const rod = this.tiers.rod;
    const line = this.tiers.line;
    h.thrash += dt * (4 + h.species.fight * 5);
    h.runTimer -= dt;
    if (h.runTimer <= 0) { // the fish surges or rests
      h.runTimer = this.rng.range(0.7, 1.7);
      h.runDir = this.rng.next() < 0.62 ? 1 : -0.35;
    }
    const surge = h.runDir * h.species.fight * (0.35 + h.stamina * 0.65);
    // Strong fish leap clear of the water. While airborne the line takes
    // the fish's whole weight: holding through a leap spikes tension,
    // easing off lets it crash back and tires it fast.
    h.leapTimer -= dt;
    if (h.leapT <= 0 && h.leapTimer <= 0 && h.species.fight >= 0.55 && h.stamina > 0.25) {
      h.leapT = 0.85;
      h.leapTimer = this.rng.range(2.2, 4.2);
      this.leapsSeen += 1;
      this.splash(h.x, LAKE.surfaceY, 1.5);
      this.events.push('splash');
      this.say(`The ${h.species.name} leaps! Ease off while it's airborne!`, 1.6);
    }
    const airborne = h.leapT > 0;
    if (airborne) {
      h.leapT -= dt;
      if (input.hold) h.tension += dt * 0.6;
      else h.stamina = Math.max(0.15, h.stamina - dt * 0.16);
      if (h.leapT <= 0) this.splash(h.x, LAKE.surfaceY, 1.7);
    }
    if (input.hold) {
      h.tension += dt * (0.55 + surge * 0.75 - rod * 0.07);
      const reelRate = (0.115 + rod * 0.032) * (h.tension > 0.92 ? 0.25 : 1);
      h.dist -= dt * reelRate * (1.25 - h.species.fight * 0.45);
      h.stamina = Math.max(0.15, h.stamina - dt * 0.055);
    } else {
      // Easing off through a leap must not slack the line to zero: the
      // airborne fish keeps the line loaded with its own weight.
      h.tension -= dt * (airborne ? 0.16 : 0.85 + rod * 0.12);
      h.dist += dt * 0.028 * surge; // it takes line back while you rest
      h.stamina = Math.min(1, h.stamina + dt * 0.03);
    }
    h.tension = clamp(h.tension, 0, 1.12);
    const safeTop = 0.78 + line * 0.055;
    if (h.tension >= 1.1) return this.loseFish('The line snapped! Ease off when the meter reddens.');
    if (h.tension <= 0.02 && this.phaseTime > 1.2 && h.leapT <= 0) return this.loseFish('Slack line — it shook the hook free.');
    if (h.dist <= 0.045) return this.landFish();
    // fish position: between bobber point and pier, thrashing near the surface as it tires
    const targetX = PIER.tipX + 60 + h.dist * 640;
    h.x += (targetX - h.x) * Math.min(1, dt * 3.2);
    h.y = LAKE.surfaceY + 26 + h.species.depth * 92 * h.stamina + Math.sin(h.thrash) * 9;
    if (h.leapT > 0) { // parabolic arc clear of the surface
      const arc = Math.sin(Math.PI * (1 - h.leapT / 0.85));
      h.y = LAKE.surfaceY - arc * 78;
      h.leapArc = arc;
    } else h.leapArc = 0;
    if (h.y < LAKE.surfaceY + 40 && this.rng.next() < dt * 5) this.splash(h.x, LAKE.surfaceY, 0.7);
    this.bobber.x = h.x;
    this.bobber.y = Math.min(h.y - 14, LAKE.surfaceY + 6);
  }

  landFish() {
    const h = this.hook;
    const bonus = Math.round(h.value * Math.min(this.streak, STREAK_MAX) * STREAK_STEP);
    h.value += bonus;
    h.bonus = bonus;
    this.streak += 1;
    this.events.push('catch');
    this.caught += 1;
    this.coins += h.value;
    this.earned += h.value;
    if (h.species.rarity >= 2) this.rarePlus += 1;
    this.bestKg = Math.max(this.bestKg, h.kg);
    this.log.unshift({ species: h.species, kg: h.kg, value: h.value });
    this.lastCatch = { species: h.species, kg: h.kg, value: h.value };
    this.phase = PHASE.CAUGHT;
    this.phaseTime = 0;
    this.floaters.push({ x: PIER.tipX + 96, y: LAKE.surfaceY - 52, text: `+${h.value} 🪙`, life: 1.8 });
    this.splash(PIER.tipX + 66, LAKE.surfaceY, 1.5);
    this.say(`Landed a ${h.species.name}! +${h.value} coins${h.bonus ? ` (streak bonus +${h.bonus})` : ''}`, 3);
  }

  loseFish(why) {
    this.streak = 0;
    this.events.push('snap');
    this.phase = PHASE.ESCAPED;
    this.phaseTime = 0;
    this.lastCatch = null;
    this.splash(this.hook.x, LAKE.surfaceY, 1.2);
    this.say(why, 3);
    this.hook = null;
  }

  stepAmbient(dt) {
    for (const s of this.swimmers) {
      s.x += s.dir * s.speed * dt;
      s.wobble += dt * 3;
      if (s.x < 238) { s.x = 238; s.dir = 1; }
      if (s.x > 908) { s.x = 908; s.dir = -1; }
      // curious fish drift toward a waiting bobber
      if (this.phase === PHASE.WAITING && Math.abs(s.x - this.bobber.x) < 190) {
        s.dir = s.x < this.bobber.x ? 1 : -1;
      }
    }
    this.splashes = this.splashes.filter((p) => (p.life -= dt) > 0);
    for (const p of this.splashes) { p.vy += 540 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.ripples = this.ripples.filter((r) => (r.life -= dt) > 0);
    for (const r of this.ripples) r.r += dt * 34;
    this.floaters = this.floaters.filter((f) => (f.life -= dt) > 0);
    for (const f of this.floaters) f.y -= dt * 26;
    if (this.rain() > 0.2 && this.rng.next() < dt * 22) {
      this.ripples.push({ x: this.rng.range(240, 905), y: LAKE.surfaceY + 2, r: 2, life: 0.7 });
    }
  }

  daySummary() {
    const goals = this.goalsMet();
    const best = this.log.reduce((a, e) => (!a || e.kg > a.kg ? e : a), null);
    return {
      caught: this.caught, earned: this.earned, coins: this.coins,
      bestKg: this.bestKg, bestName: best ? best.species.name : null,
      speciesSeen: new Set(this.log.map((e) => e.species.id)).size,
      speciesTotal: SPECIES.length, perfectStrikes: this.perfectStrikes,
      goalsDone: goals.filter((g) => g.done).length, goals,
      verdict: goals.every((g) => g.done)
        ? 'A legendary day — the pier bell rings for you!'
        : this.caught >= 6 ? 'A fine creel. The lake respects you.'
          : this.caught >= 1 ? 'Supper is sorted. Tomorrow, the big one.'
            : 'The fish won today. The dawn will come again.',
    };
  }
}
