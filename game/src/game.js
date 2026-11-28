// The rules of a run: four floating islands, each with a sunshard quota, its own countdown and a
// portal pad that stays dark until the quota is met. Dig shards, open the portal, step through and
// the run carries on to the next island; run out of time or fall past the last island and it ends.
// One step advances the falling blocks, the climber, and the dig or place the mouse asked for.
import {
  AIR, BLOCKS, DIG_COOLDOWN, HOTBAR, MAX_CARRIED, PLACE_COOLDOWN, PORTAL_SCORE, SECOND_SCORE,
  SHARD_SCORE, START_CARRIED, SUNSHARD, TILE, VIEW, WORLD,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const run = {
    mode: MODE_TITLE, island: 0, gems: 0, quota: 0, timeLeft: 0, score: 0, slot: 0,
    carried: { ...START_CARRIED }, dug: 0, placed: 0, elapsed: 0, shards: 0,
    message: '', messageTimer: 0, portalOpen: false, digCd: 0, placeCd: 0,
  };
  const camera = { x: 0, y: 0 };

  function isle() {
    return world.state.isles[run.island];
  }

  /** Drop the climber on island `i` with its quota, its clock and its share of blocks. */
  function startIsland(i) {
    run.island = Math.max(0, Math.min(world.state.isles.length - 1, i));
    const here = world.state.isles[run.island];
    run.quota = here.def.gems;
    run.gems = 0;
    run.timeLeft = here.def.time;
    run.portalOpen = false;
    run.digCd = 0;
    run.placeCd = 0;
    if (i > 0) {
      for (const id of HOTBAR) {
        run.carried[id] = Math.min(MAX_CARRIED, (run.carried[id] ?? 0) + Math.ceil(START_CARRIED[id] / 2));
      }
    }
    player.spawn(here);
    follow(1);
  }

  function reset() {
    world.generate();
    Object.assign(run, {
      island: 0, gems: 0, quota: 0, timeLeft: 0, score: 0, slot: 0, carried: { ...START_CARRIED },
      dug: 0, placed: 0, elapsed: 0, shards: 0, message: '', messageTimer: 0, portalOpen: false,
      digCd: 0, placeCd: 0,
    });
    startIsland(0);
  }

  /** Ease the camera toward the climber; rate 1 snaps it. It never shows past the sky's edges. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + 0.39) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.81) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(WORLD.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(WORLD.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function say(text, seconds = 2.2) {
    run.message = text;
    run.messageTimer = seconds;
  }

  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    if (id === SUNSHARD) {
      const shard = world.state.gems.find((s) => s.x === cx && s.y === cy);
      if (shard) shard.taken = true;
      run.gems += 1;
      run.shards += 1;
      run.score += SHARD_SCORE;
      if (run.gems >= run.quota) {
        run.portalOpen = true;
        run.score += PORTAL_SCORE;
        say('Quota met: the portal is open', 3.4);
      } else {
        say(`Sunshard ${run.gems} of ${run.quota}`, 1.6);
      }
    } else if (id in run.carried) {
      run.carried[id] = Math.min(MAX_CARRIED, run.carried[id] + 1);
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (!id || run.carried[id] <= 0 || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    return true;
  }

  /** Step through the open portal: bank the island's bonus and move the run to the next island. */
  function enterPortal() {
    run.score += Math.floor(run.timeLeft) * SECOND_SCORE;
    if (run.island >= world.state.isles.length - 1) {
      run.mode = MODE_WON;
      run.message = 'The archipelago is yours';
      return;
    }
    startIsland(run.island + 1);
    say(`Portal to ${isle().def.name}`, 3);
  }

  function fail(reason) {
    run.mode = MODE_LOST;
    run.message = reason;
  }

  /** One step of play. `controls` is { move, jumpPressed, jumpHeld, slot, dig, place, mouse }. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.elapsed += dt;
    run.timeLeft -= dt;
    run.digCd = Math.max(0, run.digCd - dt);
    run.placeCd = Math.max(0, run.placeCd - dt);
    run.messageTimer = Math.max(0, run.messageTimer - dt);

    if (run.timeLeft <= 0) {
      run.timeLeft = 0;
      fail('The last light fades');
      return;
    }

    world.settle(dt);
    world.updateDebris(dt);

    const { fell } = player.update(dt, controls.move, controls.jumpPressed, controls.jumpHeld);
    if (fell) {
      fail('Lost to the void');
      return;
    }

    if (controls.slot >= 0) run.slot = Math.min(HOTBAR.length - 1, controls.slot);
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig && run.digCd <= 0 && digAt(cell.x, cell.y)) run.digCd = DIG_COOLDOWN;
    if (controls.place && run.placeCd <= 0 && placeAt(cell.x, cell.y)) run.placeCd = PLACE_COOLDOWN;

    const pad = isle().portal;
    if (run.portalOpen && pad && player.touches(pad.x, pad.y, 2, 3)) {
      enterPortal();
      return;
    }

    follow(0.14);
  }

  reset();
  return {
    world, player, run, camera, reset, step, follow, cellAt, digAt, placeAt, startIsland,
    island: isle, blockName: (id) => BLOCKS[id].name,
  };
}
