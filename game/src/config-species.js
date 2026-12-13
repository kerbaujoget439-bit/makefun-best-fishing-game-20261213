// Emberlight Pier — species table, shop stock and day goals.
// Every name, colour and price here is original to this game.

export const VIEW = { width: 1280, height: 480 };
export const LAKE = { left: 0, right: 916, surfaceY: 252, floorY: 462 };
export const PIER = { deckY: 238, tipX: 196, anglerX: 150 };
export const DAY_SECONDS = 210;
// Landing fish without losing one builds a streak: +10% coins per streak
// step (max +50%). The last 45 seconds are golden hour: rare fish rise.
export const STREAK_STEP = 0.1;
export const STREAK_MAX = 5;
export const GOLDEN_HOUR_SECONDS = 45;
// Striking within this window of the plunge is a PERFECT STRIKE: +15% value
// and the fish starts the fight already winded.
export const PERFECT_STRIKE_SECONDS = 0.28;
export const PERFECT_STRIKE_BONUS = 0.15;
// One rain squall crosses the lake mid-day: bites come faster and rarer
// fish feed near the surface while it lasts. [start, end] in day seconds.
export const SQUALL = [64, 102];
// Where the cast lands decides what lives under the bobber. Short casts
// fish the shallows, long casts the deep channel; each species' preferred
// depth is matched against the zone, so cast length is a real choice.
export const ZONES = [
  { id: 'shallows', name: 'The Shallows', label: 'SHALLOWS', maxX: 470, depth: 0.18, blurb: 'small, quick fish' },
  { id: 'weedbed', name: 'the Weed Bed', label: 'WEED BED', maxX: 700, depth: 0.55, blurb: 'perch and pike country' },
  { id: 'deep', name: 'the Deep Channel', label: 'DEEP CHANNEL', maxX: 9999, depth: 0.9, blurb: 'old, heavy, rare' },
];
export function zoneForX(x) {
  return ZONES.find((z) => x <= z.maxX) || ZONES[ZONES.length - 1];
}

// rarity: 0 common .. 4 legendary. depth = preferred band (0 surface, 1 deep).
// fight = how hard it pulls; value scales with weight.
export const SPECIES = [
  { id: 'minnow',  name: 'Copper Minnow',   rarity: 0, minKg: 0.1, maxKg: 0.5,  base: 6,   fight: 0.25, depth: 0.15, body: '#c98a4b', belly: '#f2d8a7', fin: '#8a5a2b', pattern: 'plain' },
  { id: 'perch',   name: 'Lantern Perch',   rarity: 0, minKg: 0.3, maxKg: 1.4,  base: 14,  fight: 0.4,  depth: 0.35, body: '#d9a441', belly: '#f7e3ae', fin: '#b06a1e', pattern: 'stripes' },
  { id: 'dace',    name: 'Velvet Dace',     rarity: 1, minKg: 0.4, maxKg: 1.8,  base: 26,  fight: 0.5,  depth: 0.45, body: '#7d9bb3', belly: '#dcebf2', fin: '#4a6a82', pattern: 'spots' },
  { id: 'smelt',   name: 'Frostfin Smelt',  rarity: 1, minKg: 0.3, maxKg: 1.6,  base: 34,  fight: 0.55, depth: 0.08, body: '#bfe3ee', belly: '#ffffff', fin: '#7fb8d8', pattern: 'frost' },
  { id: 'trout',   name: 'Ember Trout',     rarity: 1, minKg: 0.6, maxKg: 2.6,  base: 42,  fight: 0.65, depth: 0.55, body: '#b85c38', belly: '#f4c99b', fin: '#7e3a20', pattern: 'spots' },
  { id: 'catfish', name: 'Mudwhisker',      rarity: 2, minKg: 1.2, maxKg: 5.5,  base: 70,  fight: 0.8,  depth: 0.9,  body: '#5d6b5a', belly: '#c9cfb4', fin: '#3c473c', pattern: 'whiskers' },
  { id: 'pike',    name: 'Glass Pike',      rarity: 2, minKg: 1.0, maxKg: 4.8,  base: 88,  fight: 0.95, depth: 0.5,  body: '#4f8f7b', belly: '#d8efe2', fin: '#2e5f50', pattern: 'stripes' },
  { id: 'goby',    name: 'Cinder Goby',     rarity: 2, minKg: 1.0, maxKg: 4.2,  base: 96,  fight: 0.9,  depth: 0.85, body: '#4a3436', belly: '#d98a5a', fin: '#ff7a3c', pattern: 'ember' },
  { id: 'koi',     name: 'Paper Koi',       rarity: 3, minKg: 0.8, maxKg: 3.2,  base: 150, fight: 0.7,  depth: 0.3,  body: '#e8e2d4', belly: '#ffffff', fin: '#c94f38', pattern: 'blotch' },
  { id: 'eel',     name: 'Moon Ribbon Eel', rarity: 3, minKg: 0.5, maxKg: 2.4,  base: 175, fight: 1.05, depth: 0.8,  body: '#8d7fc9', belly: '#e3dcff', fin: '#5d4f9e', pattern: 'ribbon' },
  { id: 'sturgeon',name: 'Old Bell Sturgeon',rarity: 4, minKg: 4.0, maxKg: 14.0, base: 340, fight: 1.3,  depth: 0.95, body: '#6b7c8c', belly: '#d5dde3', fin: '#46545f', pattern: 'plates' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOURS = ['#b8c4cc', '#7fd08c', '#5db7e8', '#c792ea', '#ffd166'];

// Weighted pick: bait tier shifts weight toward rarer fish, and the zone
// the cast landed in favours species whose home depth matches it — a short
// cast into the shallows and a long cast into the deep channel genuinely
// fish different water.
export function speciesWeights(baitTier, zoneDepth = 0.5) {
  return SPECIES.map((s, i) => {
    const base = [30, 26, 14, 11, 12, 7, 6, 5, 2.4, 1.8, 0.7][i];
    const homeWater = Math.max(0.22, 1.65 - Math.abs(s.depth - zoneDepth) * 1.35);
    return base * homeWater * (1 + baitTier * 0.55 * s.rarity);
  });
}

export const SHOP = [
  { id: 'rod',  key: '1', name: 'Rod',  tiers: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Emberglass Rod'],
    costs: [0, 90, 220, 460], blurb: 'Reel faster, calmer tension' },
  { id: 'bait', key: '2', name: 'Bait', tiers: ['Bread Crumb', 'Worm Tin', 'Glow Grubs', 'Moon Moths'],
    costs: [0, 70, 180, 380], blurb: 'Rarer fish, quicker bites' },
  { id: 'line', key: '3', name: 'Line', tiers: ['Twine Line', 'Braided Line', 'Silksteel Line', 'Bellwire Line'],
    costs: [0, 80, 200, 420], blurb: 'Wider safe tension zone' },
];

export const GOALS = [
  { id: 'coins', label: 'Earn 650 coins', target: 650, metric: 'earned' },
  { id: 'catch', label: 'Land 9 fish', target: 9, metric: 'caught' },
  { id: 'rare', label: 'Catch a Rare+ fish', target: 1, metric: 'rarePlus' },
];

export function fishValue(species, kg) {
  return Math.round(species.base * (0.55 + kg / species.maxKg));
}
