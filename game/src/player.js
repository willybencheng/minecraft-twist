// The sky climber: a box that walks the islands, jumps twice in the air and falls through the grid,
// stopped by solid cells on each axis in turn. The void below has no collision at all, so a body
// that drops past every island is gone. Also home to the reach test for the cell the mouse points at.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = {
    x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1,
    jumpsLeft: PLAYER.jumps, flash: 0, scarf: 0,
  };

  /** Whether a column's surface is level with its neighbours (a comfortable place to land). */
  function flat(isle, x) {
    if (x <= isle.left + 1 || x >= isle.right) return false;
    const top = world.topAt(x);
    return top < world.height && world.topAt(x - 1) === top && world.topAt(x + 1) === top;
  }

  /** Stand the climber on level ground a few tiles in from an island's left rim. */
  function spawn(isle) {
    let x = isle.left + 4;
    for (let d = 0; d < 10 && !flat(isle, x); d += 1) {
      if (flat(isle, isle.left + 4 + d)) x = isle.left + 4 + d;
      else if (flat(isle, isle.left + 4 - d)) x = isle.left + 4 - d;
    }
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(x) - PLAYER.height - 0.02;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
    body.jumpsLeft = PLAYER.jumps;
    body.flash = 0;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /**
   * Advance one step: `move` is -1, 0 or 1, `jumpPressed` a fresh press of a jump key and
   * `jumpHeld` whether one is still down (holding it floats the climb a little). Returns
   * `{ fell }` true when the body has dropped out of the sky.
   */
  function update(dt, move, jumpPressed, jumpHeld) {
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (body.onGround) body.jumpsLeft = PLAYER.jumps;

    if (jumpPressed) {
      if (body.onGround) {
        body.vy = -PLAYER.jump;
        body.jumpsLeft = PLAYER.jumps - 1;
      } else if (body.jumpsLeft > 0) {
        // The twist in the movement: a second, slightly weaker kick in mid-air to clear a gap.
        body.vy = -PLAYER.doubleJump;
        body.jumpsLeft -= 1;
        body.flash = 0.36;
      }
    }

    const gravity = jumpHeld && body.vy < 0 ? PLAYER.gravity * PLAYER.floatGravity : PLAYER.gravity;
    body.vy = Math.min(body.vy + gravity * dt, PLAYER.maxFall);
    body.flash = Math.max(0, body.flash - dt);
    body.scarf += dt;

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    const wasAir = !body.onGround;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else body.y = Math.ceil(ny);
      body.vy = 0;
    }
    if (body.onGround) body.jumpsLeft = PLAYER.jumps;
    if (wasAir && body.onGround) body.flash = 0;
    if (blocked(body.x, body.y)) body.y -= 1; // a block fell onto the climber: step up out of it

    return { fell: body.y > world.height - 1.5 };
  }

  /** Whether a cell is within reach of the climber's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** Whether the body overlaps a tile rectangle (the portal pad). */
  function touches(x, y, w, h) {
    return body.x < x + w && body.x + PLAYER.width > x && body.y < y + h && body.y + PLAYER.height > y;
  }

  return { body, spawn, update, reaches, overlaps, touches };
}
