// The sky archipelago: four floating islands carved from ellipses of moss, soil, rock and deepstone,
// each with sunshards buried in it and a portal pad at its far end. Reading, digging and placing
// happen on this grid; the twist lives here too, because a dug block and any loose soil that nothing
// holds up is torn out of the grid and falls into the void as debris.
import {
  AIR, BLOCKS, DEEP, DEBRIS_GRAVITY, FALL_EVERY, ISLANDS, ISLETS, MAX_DEBRIS, MOSS, ROCK,
  SOIL, SUNSHARD, WORLD,
} from './config.js';
import { cellHash } from './random.js';

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = { cells, isles: [], gems: [], debris: [], fallClock: 0 };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  // Nothing outside the grid is solid: past the islands there is only sky, and you fall through it.
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };

  /** Carve one elliptical island and return its column tops, its shards and its portal pad. */
  function carve(def, island) {
    const { left, right, top, depth } = def;
    const cx = (left + right + 1) / 2;
    const rx = (right - left + 1) / 2;
    const cy = top + depth / 2;
    const ry = depth / 2;
    const surface = new Int16Array(right - left + 1).fill(-1);

    // Level tops and rounded bellies: every surface tile is walkable, while the silhouette still
    // reads as a slab of rock torn out of the ground and left hanging in the dusk.
    for (let x = left; x <= right; x += 1) {
      const dx = (x + 0.5 - cx) / rx;
      if (Math.abs(dx) >= 0.999) continue;
      const span = ry * Math.pow(1 - dx * dx, 0.55);
      const bottom = Math.floor(cy + span);
      if (bottom < top + 1) continue;
      surface[x - left] = top;
      for (let y = top; y <= bottom; y += 1) {
        // The belly's lowest row is always deepstone, so no soil sits over the void on its own and
        // the islands do not shed blocks before the player has touched them.
        const d = y - top;
        let id = ROCK;
        if (d === 0) id = MOSS;
        else if (d <= 2 && y < bottom) id = SOIL;
        else if (y >= bottom || (d > 4 && cellHash(x, y) < 0.18)) id = DEEP;
        set(x, y, id);
      }
    }

    const isle = { def, island, left, right, surface, shards: [], portal: null };

    if (island >= 0) {
      buryShards(isle, def.gems);
      let px = Math.min(right - 2, left + Math.max(2, Math.floor((right - left) * 0.72)));
      while (px > left && surface[px - left] < 0) px -= 1;
      isle.portal = { x: px, y: surface[px - left] - 3 };
    }
    return isle;
  }

  /** Hide `count` sunshards in one island's stone, kept apart and never at the edge of its belly. */
  function buryShards(isle, count) {
    const { left, right, surface } = isle;
    const taken = [];
    const place = (x, y) => {
      set(x, y, SUNSHARD);
      const shard = { x, y, island: isle.island, taken: false };
      isle.shards.push(shard);
      state.gems.push(shard);
      taken.push(shard);
    };
    // One shard close under the moss, so a player always sees a glow worth digging for.
    const nearX = left + 3 + Math.floor(random() * Math.max(1, right - left - 6));
    if (surface[nearX - left] >= 0) place(nearX, surface[nearX - left] + 2);

    for (let attempt = 0; attempt < 600 && taken.length < count; attempt += 1) {
      const x = left + 2 + Math.floor(random() * Math.max(1, right - left - 4));
      const top = surface[x - left];
      if (top < 0) continue;
      let bottom = top;
      while (solid(x, bottom + 1) && bottom < h - 1) bottom += 1;
      if (bottom - top < 4) continue;
      const y = top + 3 + Math.floor(random() * Math.max(1, bottom - top - 3));
      if (taken.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) < 4)) continue;
      if (get(x, y) !== ROCK && get(x, y) !== DEEP) continue;
      place(x, y);
    }
    // If the island was too thin to hold them all, thread the rest just under the moss.
    for (let x = left + 2; x <= right - 2 && taken.length < count; x += 2) {
      const top = surface[x - left];
      if (top < 0) continue;
      if (taken.some((s) => Math.abs(s.x - x) < 3)) continue;
      place(x, top + 2);
    }
  }

  function generate() {
    cells.fill(AIR);
    state.gems.length = 0;
    state.debris.length = 0;
    state.isles = ISLANDS.map((def, i) => carve(def, i));
    state.islets = ISLETS.map((def) => carve(def, -1));
    state.fallClock = 0;
  }

  /** Tear a block out as falling debris and return its id, or AIR when there was nothing to dig. */
  function dig(x, y) {
    if (!inside(x, y)) return AIR;
    const id = get(x, y);
    if (id === AIR) return AIR;
    set(x, y, AIR);
    // The twist: what you mine does not vanish, it drops away and is lost to the sky.
    state.debris.push({
      x, y, vy: 0.8, vx: 0, id: id === MOSS ? SOIL : id,
      spin: cellHash(y, x) * 6.28, spinV: (cellHash(x + 7, y) - 0.5) * 6,
    });
    if (state.debris.length > MAX_DEBRIS) state.debris.splice(0, state.debris.length - MAX_DEBRIS);
    return id === MOSS ? SOIL : id;
  }

  /** Put a block in an empty cell; false when the cell is taken or out in the sky. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /** Loose soil with nothing under it lets go, a tile every FALL_EVERY seconds, and joins the debris. */
  function settle(dt) {
    state.fallClock += dt;
    let fell = 0;
    while (state.fallClock >= FALL_EVERY) {
      state.fallClock -= FALL_EVERY;
      for (let y = h - 2; y >= 0; y -= 1) {
        for (let x = 0; x < w; x += 1) {
          const id = get(x, y);
          if (!BLOCKS[id].loose || solid(x, y + 1)) continue;
          set(x, y, AIR);
          state.debris.push({
            x, y, vy: 0.4, vx: 0, id,
            spin: cellHash(y, x) * 6.28, spinV: (cellHash(x + 3, y) - 0.5) * 5,
          });
          fell += 1;
        }
      }
    }
    if (state.debris.length > MAX_DEBRIS) state.debris.splice(0, state.debris.length - MAX_DEBRIS);
    return fell;
  }

  /** Let every torn block fall, then forget the ones that have dropped out of the sky. */
  function updateDebris(dt) {
    const list = state.debris;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const d = list[i];
      d.vy = Math.min(d.vy + DEBRIS_GRAVITY * dt, 30);
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.spin += d.spinV * dt;
      if (d.y > h + 3) list.splice(i, 1);
    }
  }

  /** The topmost solid row of column x, or the sky's bottom when the column is empty. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h;
  }

  /** The island a tile belongs to (nearest island whose span covers it), or -1. */
  function islandAt(x) {
    for (const isle of state.isles) if (x >= isle.left && x <= isle.right) return isle;
    return null;
  }

  generate();
  return {
    state, width: w, height: h, get, set, solid, dig, place, settle, updateDebris, topAt,
    islandAt, generate,
  };
}
