// The four scenes behind ?shot=spawn|gem|gap|portal. Each starts from the seed's own archipelago,
// stages the climber by hand where the frame needs them, and then runs the game's real rules (digs,
// debris, camera) forward, so the same seed always paints the same frame.
import { PLAYER, STEP, TILE, VIEW } from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Screen point of a tile, for the mouse aim ring. */
function screenOf(game, cell) {
  return { x: (cell.x + 0.5) * TILE - game.camera.x, y: (cell.y + 0.5) * TILE - game.camera.y };
}

/** Put the climber on the surface at tile `x` of `isle` and let the camera snap to them. */
function standAt(game, isle, x) {
  const body = game.player.body;
  body.x = x + 0.5 - PLAYER.width / 2;
  body.y = game.world.topAt(x) - PLAYER.height - 0.02;
  body.vx = 0;
  body.vy = 0;
  body.onGround = true;
  body.jumpsLeft = PLAYER.jumps;
  game.follow(1);
}

/** Run the falling blocks on for a moment so freshly dug debris is caught in the air. */
function letFall(game, seconds) {
  for (let t = 0; t < seconds; t += STEP) {
    game.world.updateDebris(STEP);
    game.world.settle(STEP);
  }
}

/** Start scene: the climber lands on Dawnpetal Isle with the archipelago laid out ahead. */
function spawnScene(game) {
  game.reset();
  game.run.mode = MODE_PLAY;
  const isle = game.world.state.isles[0];
  standAt(game, isle, isle.left + 6);
  game.player.body.facing = 1;
  // Pan off the climbing spot so the frame holds this island, its gap and the next one.
  game.camera.x = 156;
  game.camera.y = 300;
  game.run.timeLeft = isle.def.time - 3;
  game.run.message = 'Three sunshards hide in this island';
  game.run.messageTimer = 3.2;
  return { best: 0, mouse: { x: VIEW.width * 0.62, y: VIEW.height * 0.58 } };
}

/** Gem scene: one shard pocketed, the next laid bare at the bottom of the climber's shaft. */
function gemScene(game) {
  game.reset();
  game.run.mode = MODE_PLAY;
  const isle = game.world.state.isles[0];
  const shards = game.world.state.gems.filter((s) => s.island === 0).sort((a, b) => a.y - b.y);
  const shard = shards[0];
  // One shard is already in the pouch: the counter reads 1 of 3 for real.
  const first = shards[1];
  game.player.body.x = first.x + 0.5 - PLAYER.width / 2;
  game.player.body.y = first.y + 0.5 - PLAYER.height / 2;
  game.digAt(first.x, first.y);
  // The next one is laid bare at the bottom of a shaft the climber is working into.
  const surface = isle.surface[shard.x - isle.left];
  for (let y = surface; y < shard.y; y += 1) game.world.dig(shard.x, y);
  game.world.dig(shard.x - 1, surface);
  standAt(game, isle, shard.x - 2);
  game.player.body.facing = 1;
  letFall(game, 0.24);
  game.run.message = 'Sunshard 1 of 3';
  game.run.messageTimer = 3.4;
  game.run.timeLeft = isle.def.time - 22;
  const mouse = screenOf(game, { x: shard.x, y: shard.y });
  return { best: 0, mouse };
}

/** Gap scene: mid-leap over the void between the first two islands, the second jump just spent. */
function gapScene(game) {
  game.reset();
  game.run.mode = MODE_PLAY;
  const body = game.player.body;
  const first = game.world.state.isles[0];
  const second = game.world.state.isles[1];
  body.x = (first.right + 1.2) + (second.left - first.right) / 2 - 0.4;
  body.y = Math.min(first.def.top, second.def.top) - 4.2;
  body.vx = PLAYER.speed;
  body.vy = -4.5;
  body.facing = 1;
  body.onGround = false;
  body.jumpsLeft = 0;
  body.flash = 0.22;
  game.follow(1);
  game.camera.y += 62;
  game.run.timeLeft = 74;
  game.run.message = 'Jump twice to clear the gap';
  game.run.messageTimer = 3.2;
  return { best: 0, mouse: { x: VIEW.width * 0.7, y: VIEW.height * 0.4 } };
}

/** Portal scene: every shard of Dawnpetal Isle mined, its portal open, the climber at the threshold. */
function portalScene(game) {
  game.reset();
  game.run.mode = MODE_PLAY;
  const isle = game.world.state.isles[0];
  const shards = game.world.state.gems.filter((s) => s.island === 0);
  for (const shard of shards) {
    // Each shard is mined through the game's own dig, from a reachable stance beside it.
    game.player.body.x = shard.x + 0.5 - PLAYER.width / 2;
    game.player.body.y = shard.y + 0.5 - PLAYER.height / 2;
    game.digAt(shard.x, shard.y);
    letFall(game, 0.08);
  }
  standAt(game, isle, isle.portal.x - 2);
  game.player.body.facing = 1;
  letFall(game, 0.3);
  game.run.timeLeft = 61;
  game.run.message = 'The portal is open. Step through.';
  game.run.messageTimer = 3.6;
  const mouse = screenOf(game, { x: isle.portal.x + 1, y: isle.portal.y + 1 });
  return { best: 0, mouse };
}

/** Title scene: the climber on Dawnpetal Isle under the title card. */
function titleScene(game) {
  game.reset();
  const isle = game.world.state.isles[0];
  standAt(game, isle, isle.left + 7);
  game.run.mode = MODE_TITLE;
  game.camera.y -= 40;
  return { best: 0, mouse: { x: VIEW.width / 2, y: VIEW.height / 2 } };
}

/** Clear scene: the run's own win card, with a finished score to read. */
function clearScene(game) {
  game.reset();
  Object.assign(game.run, { mode: MODE_WON, score: 4120, shards: 16, elapsed: 248 });
  return { best: 4380, mouse: { x: VIEW.width / 2, y: VIEW.height / 2 } };
}

/** Void scene: the run's own game-over card. */
function voidScene(game) {
  game.reset();
  Object.assign(game.run, {
    mode: MODE_LOST, message: 'Lost to the void', score: 900, shards: 4, island: 1, elapsed: 97,
  });
  return { best: 4380, mouse: { x: VIEW.width / 2, y: VIEW.height / 2 } };
}

/** Stage the named scene on `game`, returning the best score to show and where the mouse points. */
export function stageShot(name, game) {
  switch (name) {
    case 'gem':
      return gemScene(game);
    case 'gap':
      return gapScene(game);
    case 'portal':
      return portalScene(game);
    case 'title':
      return titleScene(game);
    case 'clear':
      return clearScene(game);
    case 'void':
      return voidScene(game);
    default:
      return spawnScene(game);
  }
}
