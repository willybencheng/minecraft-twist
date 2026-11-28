// Drawing the sky and everything hanging in it: the parallax backdrop, block faces with their
// speckles and facets, sunshards glowing through the stone, torn blocks tumbling into the void, the
// portals, the climber, the aim ring, and then whichever HUD or screen the run is on.
import { AIR, BLOCKS, PLAYER, ROCK, SUNSHARD, TILE, VIEW } from './config.js';
import { cellHash } from './random.js';
import { createBackdrop } from './backdrop.js';
import { drawHud, drawLost, drawPaused, drawTitle, drawWon } from './hud.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

export function createRenderer(canvas, seed = 7) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  const backdrop = createBackdrop(seed);

  function drawFace(id, sx, sy, wx, wy, aboveOpen) {
    const block = BLOCKS[id];
    g.fillStyle = block.color;
    g.fillRect(sx, sy, TILE, TILE);
    const n = cellHash(wx, wy);

    if (block.face === 'moss') {
      g.fillStyle = 'rgba(190, 255, 216, 0.35)';
      g.fillRect(sx, sy, TILE, 3 + Math.round(n * 3));
      g.fillStyle = 'rgba(12, 52, 44, 0.22)';
      g.fillRect(sx, sy + TILE - 5, TILE, 5);
      g.fillStyle = 'rgba(210, 255, 226, 0.45)';
      for (let i = 0; i < 3; i += 1) {
        const bx = sx + 4 + ((n * 97 + i * 29) % 24);
        g.fillRect(bx, sy - 3 - (i % 2) * 2, 2, 4);
      }
    } else if (block.face === 'soil') {
      g.fillStyle = 'rgba(40, 22, 12, 0.25)';
      for (let i = 0; i < 4; i += 1) {
        const bx = sx + ((n * 131 + i * 53) % 26);
        const by = sy + ((n * 211 + i * 71) % 26);
        g.fillRect(bx, by, 3 + (i % 2), 3);
      }
    } else if (block.face === 'rock') {
      g.fillStyle = 'rgba(226, 238, 255, 0.09)';
      g.beginPath();
      g.moveTo(sx + 3, sy + TILE - 4);
      g.lineTo(sx + TILE - 4, sy + 3);
      g.lineTo(sx + TILE - 4, sy + TILE - 4);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(16, 22, 48, 0.16)';
      g.fillRect(sx + 3, sy + 3, 2 + (n > 0.6 ? 2 : 0), 2);
      g.fillRect(sx + TILE * 0.55, sy + TILE * 0.62, 3, 3);
    } else if (block.face === 'deep') {
      g.strokeStyle = 'rgba(8, 12, 30, 0.24)';
      g.lineWidth = 2;
      g.beginPath();
      if (n > 0.5) {
        g.moveTo(sx + 2, sy + TILE * 0.7);
        g.lineTo(sx + TILE * 0.7, sy + 2);
      } else {
        g.moveTo(sx + TILE * 0.3, sy + 2);
        g.lineTo(sx + 2, sy + TILE * 0.7);
      }
      g.stroke();
      g.fillStyle = 'rgba(130, 158, 224, 0.13)';
      g.fillRect(sx + TILE * 0.62, sy + TILE * 0.6, 4, 4);
    } else if (block.face === 'plank') {
      g.fillStyle = 'rgba(90, 52, 24, 0.35)';
      for (let i = 1; i < 3; i += 1) g.fillRect(sx, sy + (TILE / 3) * i, TILE, 2);
      g.fillStyle = 'rgba(255, 230, 190, 0.35)';
      g.fillRect(sx + 4, sy + 5, TILE - 8, 2);
    }

    // A little stable shade per cell, so a field of one colour still reads as stacked blocks.
    g.fillStyle = `rgba(5, 9, 26, ${0.045 + cellHash(wx + 13, wy + 7) * 0.085})`;
    g.fillRect(sx, sy, TILE, TILE);
    if (aboveOpen) {
      g.fillStyle = 'rgba(255, 244, 220, 0.16)';
      g.fillRect(sx, sy, TILE, 2);
    }
    g.strokeStyle = 'rgba(8, 12, 30, 0.16)';
    g.lineWidth = 1;
    g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
  }

  function drawTiles(game) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const x1 = Math.ceil((camera.x + VIEW.width) / TILE) + 1;
    const y0 = Math.floor(camera.y / TILE) - 1;
    const y1 = Math.ceil((camera.y + VIEW.height) / TILE) + 1;
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round(y * TILE - camera.y);
        if (id === AIR) {
          // A tunnel dug into an island is a hole with walls, not a window: shade it so it reads.
          if (world.solid(x - 1, y) && world.solid(x + 1, y)) {
            g.fillStyle = 'rgba(8, 11, 28, 0.42)';
            g.fillRect(sx, sy, TILE, TILE);
          }
          continue;
        }
        if (id === SUNSHARD) {
          drawShardCell(sx, sy, x, y);
          continue;
        }
        drawFace(id, sx, sy, x, y, world.get(x, y - 1) === AIR);
      }
    }
  }

  function drawShardCell(sx, sy, x, y) {
    const n = cellHash(x, y);
    g.fillStyle = BLOCKS[ROCK].color;
    g.fillRect(sx, sy, TILE, TILE);
    g.fillStyle = 'rgba(16, 34, 60, 0.35)';
    g.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
    g.fillStyle = 'rgba(255, 255, 255, 0.07)';
    g.beginPath();
    g.moveTo(sx + 3, sy + TILE - 4);
    g.lineTo(sx + TILE - 4, sy + 3);
    g.lineTo(sx + TILE - 4, sy + TILE - 4);
    g.closePath();
    g.fill();
    g.save();
    g.translate(sx + TILE / 2, sy + TILE / 2);
    g.rotate(n * 0.6 - 0.3);
    const size = TILE * 0.36;
    g.beginPath();
    g.moveTo(0, -size);
    g.lineTo(size * 0.74, -size * 0.1);
    g.lineTo(size * 0.34, size);
    g.lineTo(-size * 0.34, size);
    g.lineTo(-size * 0.74, -size * 0.1);
    g.closePath();
    g.fillStyle = '#5ff6e0';
    g.shadowColor = '#5ff6e0';
    g.shadowBlur = 16;
    g.fill();
    g.shadowBlur = 0;
    g.beginPath();
    g.moveTo(-size * 0.1, -size * 0.85);
    g.lineTo(size * 0.24, -size * 0.1);
    g.lineTo(-size * 0.04, size * 0.7);
    g.lineTo(-size * 0.4, -size * 0.05);
    g.closePath();
    g.fillStyle = 'rgba(220, 255, 255, 0.85)';
    g.fill();
    g.restore();
  }

  /** Sunshards still in the stone shine through it, so an island is read by its glow. */
  function drawShardGlow(game, time) {
    const { camera } = game;
    for (const shard of game.world.state.gems) {
      if (shard.taken) continue;
      const cx = (shard.x + 0.5) * TILE - camera.x;
      const cy = (shard.y + 0.5) * TILE - camera.y;
      if (cx < -80 || cx > VIEW.width + 80 || cy < -80 || cy > VIEW.height + 80) continue;
      const phase = cellHash(shard.x, shard.y) * 6.28;
      const pulse = 0.55 + 0.45 * Math.sin(time * 2.1 + phase);
      const radius = TILE * (1.15 + pulse * 0.35);
      const halo = g.createRadialGradient(cx, cy, 2, cx, cy, radius);
      halo.addColorStop(0, `rgba(130, 255, 240, ${0.35 + pulse * 0.2})`);
      halo.addColorStop(0.45, `rgba(90, 220, 220, ${0.14 + pulse * 0.08})`);
      halo.addColorStop(1, 'rgba(80, 200, 210, 0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(cx, cy, radius, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 3; i += 1) {
        const rise = ((time * 0.42 + i * 0.33 + phase) % 1);
        const px = cx + Math.sin(time * 1.4 + i * 2 + phase) * 12;
        const py = cy - 8 - rise * 30;
        g.fillStyle = `rgba(190, 255, 250, ${(1 - rise) * 0.7})`;
        g.beginPath();
        g.arc(px, py, 1.6, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  function drawPortals(game, time) {
    const { camera, run } = game;
    for (const isle of game.world.state.isles) {
      const pad = isle.portal;
      if (!pad) continue;
      const cx = (pad.x + 1) * TILE - camera.x;
      const baseY = (pad.y + 3) * TILE - camera.y;
      const rx = TILE * 0.98;
      const ry = TILE * 1.46;
      if (cx < -160 || cx > VIEW.width + 160 || baseY < -160 || baseY > VIEW.height + 160) continue;
      const here = isle.island === run.island;
      const open = here && run.portalOpen;
      const used = isle.island < run.island;
      const cy = baseY - ry;

      // A ring of old stone standing in the moss, dark until the island's shards are gathered.
      g.fillStyle = 'rgba(10, 14, 34, 0.34)';
      g.beginPath();
      g.ellipse(cx, baseY + 2, rx * 1.05, 7, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = used ? 'rgba(78, 68, 112, 0.95)' : 'rgba(64, 78, 122, 0.98)';
      g.lineWidth = 8;
      g.beginPath();
      g.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(cx, cy, rx + 6, ry + 6, 0, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        g.fillStyle = used ? 'rgba(150, 130, 190, 0.5)' : 'rgba(150, 210, 255, 0.55)';
        g.beginPath();
        g.arc(cx + Math.cos(a) * (rx + 3), cy + Math.sin(a) * (ry + 3), 2.4, 0, Math.PI * 2);
        g.fill();
      }

      if (open) {
        const swirl = g.createRadialGradient(cx, cy, 4, cx, cy, rx * 1.1);
        swirl.addColorStop(0, 'rgba(235, 255, 255, 0.95)');
        swirl.addColorStop(0.35, 'rgba(120, 250, 235, 0.85)');
        swirl.addColorStop(0.75, 'rgba(96, 130, 255, 0.55)');
        swirl.addColorStop(1, 'rgba(120, 80, 220, 0.12)');
        g.fillStyle = swirl;
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.save();
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        g.clip();
        for (let i = 0; i < 3; i += 1) {
          g.strokeStyle = `rgba(230, 255, 255, ${0.34 - i * 0.08})`;
          g.lineWidth = 2.5;
          g.beginPath();
          const start = time * (0.9 + i * 0.35) + i * 2.1;
          g.arc(cx, cy, rx * (0.3 + i * 0.2), start, start + 1.9);
          g.stroke();
        }
        g.restore();
        g.strokeStyle = 'rgba(180, 255, 245, 0.9)';
        g.lineWidth = 3;
        g.shadowColor = '#7ef7e6';
        g.shadowBlur = 22;
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        g.stroke();
        g.shadowBlur = 0;
        for (let i = 0; i < 5; i += 1) {
          const a = time * 0.9 + i * 1.256;
          const px = cx + Math.cos(a) * rx * 1.18;
          const py = cy + Math.sin(a) * ry * 1.1;
          g.fillStyle = 'rgba(200, 255, 250, 0.85)';
          g.beginPath();
          g.arc(px, py, 2.2, 0, Math.PI * 2);
          g.fill();
        }
      } else {
        g.fillStyle = used ? 'rgba(30, 24, 58, 0.6)' : 'rgba(16, 20, 46, 0.72)';
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.setLineDash([7, 9]);
        g.lineDashOffset = -time * 12;
        g.strokeStyle = here ? 'rgba(150, 210, 255, 0.45)' : 'rgba(120, 140, 190, 0.25)';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(cx, cy, rx * 0.95, ry * 0.95, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        if (here) {
          g.fillStyle = 'rgba(196, 232, 255, 0.88)';
          g.font = '700 12px system-ui, sans-serif';
          g.textAlign = 'center';
          g.fillText(`${run.quota - run.gems} SHARDS`, cx, cy + 5);
          g.font = '600 9px system-ui, sans-serif';
          g.fillStyle = 'rgba(150, 196, 236, 0.7)';
          g.fillText('SEALED', cx, cy - 16);
        }
      }
    }
    g.textAlign = 'left';
  }

  function drawDebris(game) {
    const { camera } = game;
    for (const d of game.world.state.debris) {
      const sx = (d.x + 0.5) * TILE - camera.x;
      const sy = (d.y + 0.5) * TILE - camera.y;
      if (sx < -60 || sx > VIEW.width + 60 || sy < -60 || sy > VIEW.height + 80) continue;
      const fade = Math.max(0, Math.min(1, (game.world.height + 1 - d.y) / 6));
      g.save();
      g.globalAlpha = 0.9 * fade;
      g.translate(sx, sy);
      g.rotate(d.spin);
      g.fillStyle = BLOCKS[d.id].color ?? '#ffffff';
      g.fillRect(-TILE * 0.31, -TILE * 0.31, TILE * 0.62, TILE * 0.62);
      g.fillStyle = 'rgba(0, 0, 0, 0.22)';
      g.fillRect(-TILE * 0.31, TILE * 0.11, TILE * 0.62, TILE * 0.2);
      g.restore();
    }
  }

  function drawPlayer(game, time) {
    const { body } = game.player;
    const cam = game.camera;
    const x = body.x * TILE - cam.x;
    const y = body.y * TILE - cam.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;

    if (body.flash > 0) {
      const k = 1 - body.flash / 0.36;
      g.strokeStyle = `rgba(150, 250, 240, ${0.75 * (1 - k)})`;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(x + w / 2, y + h * 0.72, 12 + k * 30, 6 + k * 15, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // Scarf, trailing against the direction of travel.
    const flap = Math.sin(body.scarf * 9) * 3;
    g.fillStyle = 'rgba(255, 128, 152, 0.9)';
    g.beginPath();
    g.moveTo(x + w / 2 - body.facing * 4, y + 12);
    g.lineTo(x + w / 2 - body.facing * (26 + flap), y + 20 + flap);
    g.lineTo(x + w / 2 - body.facing * 22, y + 30 - flap);
    g.closePath();
    g.fill();

    const suit = g.createLinearGradient(x, y, x + w, y + h);
    suit.addColorStop(0, '#ffe7a6');
    suit.addColorStop(1, '#ffb469');
    g.fillStyle = suit;
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.fill();
    g.strokeStyle = 'rgba(90, 52, 24, 0.45)';
    g.lineWidth = 1.5;
    g.stroke();

    // Visor.
    g.fillStyle = '#22304e';
    g.beginPath();
    g.roundRect(x + (body.facing > 0 ? w * 0.3 : w * 0.18), y + 8, w * 0.5, 11, 5);
    g.fill();
    g.fillStyle = 'rgba(140, 246, 255, 0.95)';
    g.fillRect(x + (body.facing > 0 ? w * 0.34 : w * 0.22), y + 11, 5, 4);

    // Boots and a belt of shards.
    g.fillStyle = '#3d3352';
    g.fillRect(x + 2, y + h - 7, w / 2 - 3, 6);
    g.fillRect(x + w / 2 + 1, y + h - 7, w / 2 - 3, 6);
    g.fillStyle = 'rgba(110, 246, 230, 0.9)';
    g.fillRect(x + w * 0.42, y + 24, 3, 3);
    g.fillRect(x + w * 0.42, y + 30, 3, 3);
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const x = cell.x * TILE - game.camera.x;
    const y = cell.y * TILE - game.camera.y;
    const shard = game.world.get(cell.x, cell.y) === SUNSHARD;
    g.fillStyle = shard ? 'rgba(120, 255, 240, 0.16)' : 'rgba(255, 255, 255, 0.10)';
    g.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
    g.strokeStyle = shard ? 'rgba(150, 255, 244, 0.95)' : 'rgba(255, 255, 255, 0.85)';
    g.lineWidth = 3;
    const corner = 9;
    g.beginPath();
    g.moveTo(x, y + corner);
    g.lineTo(x, y);
    g.lineTo(x + corner, y);
    g.moveTo(x + TILE - corner, y);
    g.lineTo(x + TILE, y);
    g.lineTo(x + TILE, y + corner);
    g.moveTo(x + TILE, y + TILE - corner);
    g.lineTo(x + TILE, y + TILE);
    g.lineTo(x + TILE - corner, y + TILE);
    g.moveTo(x + corner, y + TILE);
    g.lineTo(x, y + TILE);
    g.lineTo(x, y + TILE - corner);
    g.stroke();
  }

  /** Paint the whole frame for `game` in its mode; `best` is the best score kept (0 for none). */
  function draw(game, mouse, best) {
    const time = performance.now() / 1000;
    backdrop.draw(g, game.camera, time);
    // Torn blocks fall behind the island they came from, so they drop out of a shaft and reappear
    // under the belly on their way to the void.
    drawDebris(game);
    drawTiles(game);
    drawShardGlow(game, time);
    drawPortals(game, time);
    drawPlayer(game, time);
    const { run } = game;
    if (run.mode === MODE_PLAY) {
      drawAim(game, mouse);
      drawHud(g, game);
    } else if (run.mode === MODE_TITLE) {
      drawTitle(g, game, best);
    } else if (run.mode === MODE_PAUSED) {
      drawHud(g, game);
      drawPaused(g, game);
    } else if (run.mode === MODE_WON) {
      drawWon(g, game, best);
    } else if (run.mode === MODE_LOST) {
      drawLost(g, game, best);
    }
  }

  return { draw };
}
