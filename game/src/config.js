// Every tuning number of Sky Quarry in one place: the sky it hangs in, the block kinds, the four
// floating islands and their gem quotas, the clock each island gives you, and the climber's body,
// speed and double jump. Tiles are the unit of length; seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;
/** The sky the islands float in, in tiles. There is no floor anywhere. */
export const WORLD = { width: 124, height: 46 };

/** Every this many seconds each loose block with air under it lets go and falls. */
export const FALL_EVERY = 0.14;
/** How hard a block torn loose falls, and how many torn blocks may be in the air at once. */
export const DEBRIS_GRAVITY = 26;
export const MAX_DEBRIS = 320;

export const AIR = 0;
export const MOSS = 1;
export const SOIL = 2;
export const ROCK = 3;
export const DEEP = 4;
export const SUNSHARD = 5;
export const PLANK = 6;

/**
 * Each block kind: its name, its flat colour, whether it is solid, whether it lets go when nothing
 * holds it up, whether it glows, and the pattern its face is drawn with.
 */
export const BLOCKS = [
  { name: 'Sky', color: null, solid: false, loose: false, glow: false, face: 'none' },
  { name: 'Moss', color: '#5ecf96', solid: true, loose: false, glow: false, face: 'moss' },
  { name: 'Soil', color: '#8a5a3a', solid: true, loose: true, glow: false, face: 'soil' },
  { name: 'Rock', color: '#6d7ea8', solid: true, loose: false, glow: false, face: 'rock' },
  { name: 'Deepstone', color: '#3c4470', solid: true, loose: false, glow: false, face: 'deep' },
  { name: 'Sunshard', color: '#5ff6e0', solid: true, loose: false, glow: true, face: 'shard' },
  { name: 'Plank', color: '#d29a5f', solid: true, loose: false, glow: false, face: 'plank' },
];

/** The blocks the climber can place, in hotbar order (keys 1 to 3); moss digs out as soil. */
export const HOTBAR = [SOIL, ROCK, PLANK];

/** What each island starts you carrying, and the most of one block you may hold. */
export const START_CARRIED = { [SOIL]: 8, [ROCK]: 6, [PLANK]: 3 };
export const MAX_CARRIED = 99;

/**
 * The archipelago: four floating islands at different heights, left to right, with a gap between
 * each pair. `top` is the surface row at the island's middle, `depth` how far its belly hangs; the
 * ellipse between them is what the island is carved from. Every island hides `gems` sunshards and
 * gives `time` seconds to find them all and open its portal.
 */
export const ISLANDS = [
  { name: 'Dawnpetal Isle', left: 6, right: 29, top: 22, depth: 8, gems: 3, time: 90 },
  { name: 'Amber Shelf', left: 36, right: 57, top: 24, depth: 6, gems: 4, time: 95 },
  { name: 'Glass Crag', left: 64, right: 85, top: 22, depth: 9, gems: 4, time: 95 },
  { name: 'Void Crown', left: 92, right: 116, top: 25, depth: 7, gems: 5, time: 110 },
];

/** Little islets that carry no shards: sky furniture, and a landmark between the big islands. */
export const ISLETS = [
  { left: 31, right: 36, top: 34, depth: 4 },
  { left: 59, right: 63, top: 36, depth: 3 },
  { left: 87, right: 91, top: 35, depth: 4 },
];

/** Points for a sunshard, for opening a portal, and for every second left when you step through. */
export const SHARD_SCORE = 100;
export const PORTAL_SCORE = 300;
export const SECOND_SCORE = 5;

export const PLAYER = {
  width: 0.78,
  height: 1.62,
  speed: 6.8,
  jump: 13.2,
  doubleJump: 12.2,
  gravity: 36,
  floatGravity: 0.72,
  maxFall: 26,
  reach: 4.8,
  jumps: 2,
};

/** How long a dig or a place takes to repeat while the button is held, in seconds. */
export const DIG_COOLDOWN = 0.16;
export const PLACE_COOLDOWN = 0.14;

export const BEST_KEY = 'sky-quarry-best';
