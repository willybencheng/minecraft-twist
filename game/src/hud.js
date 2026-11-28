// The HUD and the screens that sit over the world: the island panel with its shard quota, score and
// countdown bar, the archipelago map, the block hotbar, and the title, paused, win and lost screens.
import { BLOCKS, HOTBAR, ISLANDS, PLAYER, VIEW } from './config.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function panel(g, x, y, w, h, radius = 16) {
  g.fillStyle = 'rgba(9, 13, 34, 0.62)';
  g.strokeStyle = 'rgba(132, 202, 255, 0.20)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  g.fill();
  g.stroke();
}

function shardIcon(g, x, y, size, color = '#63f6e4') {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.moveTo(0, -size);
  g.lineTo(size * 0.72, 0);
  g.lineTo(0, size);
  g.lineTo(-size * 0.72, 0);
  g.closePath();
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = size * 1.6;
  g.fill();
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.beginPath();
  g.moveTo(0, -size * 0.75);
  g.lineTo(size * 0.3, 0);
  g.lineTo(0, size * 0.35);
  g.closePath();
  g.fill();
  g.restore();
}

function timerColor(fraction) {
  if (fraction > 0.5) return '#6ef0c4';
  if (fraction > 0.25) return '#ffd06a';
  return '#ff6b6b';
}

function drawIslandPanel(g, game) {
  const { run } = game;
  const x = 18;
  const y = 18;
  const w = 348;
  panel(g, x, y, w, 124);
  g.textAlign = 'left';
  g.font = `600 11px ${FONT}`;
  g.fillStyle = 'rgba(150, 198, 236, 0.9)';
  g.fillText(`ISLE ${run.island + 1} OF ${ISLANDS.length}`, x + 18, y + 26);
  g.textAlign = 'right';
  g.fillStyle = 'rgba(255, 226, 170, 0.95)';
  g.font = `700 13px ${FONT}`;
  g.fillText(`SCORE ${run.score.toLocaleString('en-US')}`, x + w - 18, y + 26);

  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  g.font = `700 23px ${FONT}`;
  g.fillText(ISLANDS[run.island].name, x + 18, y + 56);

  shardIcon(g, x + 26, y + 78, 8);
  g.fillStyle = '#d9fbff';
  g.font = `700 20px ${FONT}`;
  g.fillText(`${run.gems} / ${run.quota}`, x + 42, y + 85);

  g.textAlign = 'right';
  g.fillStyle = run.portalOpen ? '#8ef7e2' : 'rgba(190, 220, 240, 0.8)';
  g.font = `700 15px ${FONT}`;
  g.fillText(run.portalOpen ? 'PORTAL OPEN' : `${formatTime(run.timeLeft)}`, x + w - 18, y + 85);

  const fraction = Math.max(0, Math.min(1, run.timeLeft / ISLANDS[run.island].time));
  const barX = x + 18;
  const barY = y + 101;
  const barW = w - 36;
  g.fillStyle = 'rgba(255, 255, 255, 0.12)';
  g.beginPath();
  g.roundRect(barX, barY, barW, 9, 4.5);
  g.fill();
  g.fillStyle = timerColor(fraction);
  g.beginPath();
  g.roundRect(barX, barY, Math.max(4, barW * fraction), 9, 4.5);
  g.fill();
}

function drawMap(g, game) {
  const { run, world } = game;
  const w = 268;
  const h = 108;
  const x = VIEW.width - w - 18;
  const y = 18;
  panel(g, x, y, w, h);
  g.textAlign = 'left';
  g.font = `600 10px ${FONT}`;
  g.fillStyle = 'rgba(150, 198, 236, 0.9)';
  g.fillText('THE ARCHIPELAGO', x + 16, y + 22);

  const scale = 1.5;
  const mapW = 124 * scale;
  const ox = x + (w - mapW) / 2;
  const oy = y + 30;
  for (const isle of world.state.isles) {
    const iw = (isle.right - isle.left + 1) * scale;
    const ih = isle.def.depth * scale;
    const ix = ox + isle.left * scale;
    const iy = oy + (isle.def.top - 10) * scale;
    const now = isle.island === run.island;
    g.fillStyle = now ? 'rgba(126, 240, 216, 0.85)' : 'rgba(96, 116, 170, 0.65)';
    g.beginPath();
    g.roundRect(ix, iy, iw, ih, 5);
    g.fill();
    if (now) {
      g.strokeStyle = 'rgba(126, 240, 216, 0.5)';
      g.lineWidth = 6;
      g.beginPath();
      g.roundRect(ix - 2, iy - 2, iw + 4, ih + 4, 7);
      g.stroke();
    }
    const pad = isle.portal;
    if (pad) {
      g.fillStyle = isle.island === run.island && run.portalOpen ? '#b6fff2' : 'rgba(255, 255, 255, 0.28)';
      g.beginPath();
      g.arc(ox + (pad.x + 1) * scale, oy + (pad.y + 1.5 - 10) * scale, 2.4, 0, Math.PI * 2);
      g.fill();
    }
  }
  const b = game.player.body;
  g.fillStyle = '#ffffff';
  g.shadowColor = '#9df6ff';
  g.shadowBlur = 8;
  g.beginPath();
  g.arc(ox + (b.x + PLAYER.width / 2) * scale, oy + (b.y - 10) * scale, 3, 0, Math.PI * 2);
  g.fill();
  g.shadowBlur = 0;
}

function drawHotbar(g, game) {
  const { run } = game;
  const size = 58;
  const gap = 12;
  const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
  const x0 = VIEW.width / 2 - total / 2;
  const y = VIEW.height - 82;
  HOTBAR.forEach((id, i) => {
    const x = x0 + i * (size + gap);
    g.fillStyle = i === run.slot ? 'rgba(24, 34, 68, 0.88)' : 'rgba(9, 13, 34, 0.6)';
    g.strokeStyle = i === run.slot ? '#8ef7e2' : 'rgba(140, 170, 210, 0.25)';
    g.lineWidth = i === run.slot ? 2.5 : 1.5;
    g.beginPath();
    g.roundRect(x, y, size, size, 10);
    g.fill();
    g.stroke();
    g.fillStyle = BLOCKS[id].color;
    g.beginPath();
    g.roundRect(x + 12, y + 10, size - 24, size - 24, 5);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(x + 12, y + 10, size - 24, 3);
    g.fillStyle = '#ffffff';
    g.font = `700 12px ${FONT}`;
    g.textAlign = 'right';
    g.fillText(String(run.carried[id] ?? 0), x + size - 7, y + size - 7);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(210, 232, 250, 0.8)';
    g.font = `700 11px ${FONT}`;
    g.fillText(String(i + 1), x + 8, y + size - 8);
  });
}

function drawMessage(g, game) {
  const { run } = game;
  if (!run.message || run.messageTimer <= 0) return;
  const alpha = Math.min(1, run.messageTimer * 2.2);
  g.save();
  g.globalAlpha = alpha;
  g.font = `600 17px ${FONT}`;
  g.textAlign = 'center';
  const width = g.measureText(run.message).width + 44;
  g.fillStyle = 'rgba(9, 13, 34, 0.7)';
  g.strokeStyle = 'rgba(132, 202, 255, 0.22)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(VIEW.width / 2 - width / 2, 156, width, 38, 19);
  g.fill();
  g.stroke();
  g.fillStyle = '#e8f7ff';
  g.fillText(run.message, VIEW.width / 2, 181);
  g.restore();
}

export function drawHud(g, game) {
  drawIslandPanel(g, game);
  drawMap(g, game);
  drawHotbar(g, game);
  drawMessage(g, game);
}

function card(g, lines, tone = 'rgba(7, 10, 28, 0.78)') {
  g.fillStyle = tone;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.textAlign = 'center';
  for (const line of lines) {
    g.font = line.font;
    g.fillStyle = line.color ?? '#ffffff';
    if (line.glow) {
      g.shadowColor = line.glow;
      g.shadowBlur = line.blur ?? 26;
    }
    g.fillText(line.text, VIEW.width / 2, line.y);
    g.shadowBlur = 0;
    g.shadowColor = 'transparent';
  }
}

function bestLine(best) {
  return best > 0 ? `BEST SCORE ${best.toLocaleString('en-US')}` : 'NO SCORE YET';
}

export function drawTitle(g, game, best) {
  const shade = g.createLinearGradient(0, 0, 0, VIEW.height);
  shade.addColorStop(0, 'rgba(6, 9, 26, 0.55)');
  shade.addColorStop(0.45, 'rgba(6, 9, 26, 0.18)');
  shade.addColorStop(1, 'rgba(6, 9, 26, 0.82)');
  g.fillStyle = shade;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  g.textAlign = 'center';
  g.font = `700 14px ${FONT}`;
  g.fillStyle = 'rgba(160, 220, 255, 0.9)';
  g.fillText('AN ARCHIPELAGO WITH NO FLOOR', VIEW.width / 2, 168);

  g.font = `800 92px ${FONT}`;
  g.fillStyle = '#f4feff';
  g.shadowColor = 'rgba(104, 240, 255, 0.85)';
  g.shadowBlur = 42;
  g.fillText('SKY QUARRY', VIEW.width / 2, 254);
  g.shadowBlur = 0;

  const band = g.createLinearGradient(0, 360, 0, VIEW.height);
  band.addColorStop(0, 'rgba(5, 8, 24, 0)');
  band.addColorStop(0.3, 'rgba(5, 8, 24, 0.58)');
  band.addColorStop(1, 'rgba(5, 8, 24, 0.82)');
  g.fillStyle = band;
  g.fillRect(0, 360, VIEW.width, VIEW.height - 360);

  g.font = `500 21px ${FONT}`;
  g.fillStyle = 'rgba(228, 240, 255, 0.92)';
  g.fillText('Four islands float in the dusk, each hiding sunshards behind its stone.', VIEW.width / 2, 302);
  g.fillText('Mine the quota before the light goes out, then step into the open portal.', VIEW.width / 2, 332);

  const controls = [
    'A  D   walk        SPACE   jump, twice in the air',
    'LEFT CLICK   mine        RIGHT CLICK   build       1 2 3   pick a block',
  ];
  g.font = `600 15px ${FONT}`;
  controls.forEach((text, i) => {
    g.fillStyle = 'rgba(196, 228, 250, 0.88)';
    g.fillText(text, VIEW.width / 2, 468 + i * 28);
  });
  g.font = `500 15px ${FONT}`;
  g.fillStyle = 'rgba(255, 208, 158, 0.9)';
  g.fillText('What you mine falls into the void. Do not mine under your feet.', VIEW.width / 2, 546);

  const pulse = 0.62 + 0.38 * Math.sin(performance.now() / 320);
  g.font = `700 26px ${FONT}`;
  g.fillStyle = `rgba(255, 255, 255, ${pulse})`;
  g.shadowColor = 'rgba(126, 240, 216, 0.7)';
  g.shadowBlur = 20;
  g.fillText('PRESS SPACE TO CLIMB', VIEW.width / 2, 654);
  g.shadowBlur = 0;

  g.font = `600 13px ${FONT}`;
  g.fillStyle = 'rgba(168, 198, 226, 0.85)';
  g.fillText(bestLine(best), VIEW.width / 2, 692);
}

export function drawPaused(g, game) {
  g.fillStyle = 'rgba(6, 9, 26, 0.62)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.textAlign = 'center';
  g.font = `800 62px ${FONT}`;
  g.fillStyle = '#ffffff';
  g.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  g.font = `500 19px ${FONT}`;
  g.fillStyle = 'rgba(205, 228, 248, 0.9)';
  g.fillText('The islands wait. Press P or Space to go on.', VIEW.width / 2, VIEW.height / 2 + 40);
}

export function drawWon(g, game, best) {
  const { run } = game;
  card(g, [
    { text: 'ARCHIPELAGO CLEARED', font: `800 66px ${FONT}`, y: 236, glow: 'rgba(120, 255, 226, 0.8)', blur: 38 },
    { text: 'Every portal stepped through, every shard in the sky pocketed.', font: `500 20px ${FONT}`, y: 286, color: 'rgba(214, 238, 255, 0.9)' },
    { text: run.score.toLocaleString('en-US'), font: `800 74px ${FONT}`, y: 386, color: '#ffe6a8' },
    { text: 'FINAL SCORE', font: `700 13px ${FONT}`, y: 420, color: 'rgba(255, 226, 170, 0.8)' },
    { text: `${run.shards ?? 0} sunshards mined   ·   ${formatTime(run.elapsed)} in the sky`, font: `500 18px ${FONT}`, y: 454, color: 'rgba(205, 228, 248, 0.9)' },
    { text: bestLine(best), font: `600 15px ${FONT}`, y: 486, color: 'rgba(150, 198, 236, 0.9)' },
    { text: 'PRESS SPACE TO FLY THE ISLANDS AGAIN', font: `700 22px ${FONT}`, y: 556, color: '#ffffff' },
  ]);
}

export function drawLost(g, game, best) {
  const { run } = game;
  card(g, [
    { text: run.message || 'LOST TO THE SKY', font: `800 58px ${FONT}`, y: 262, color: '#ffd9d0', glow: 'rgba(255, 120, 120, 0.55)', blur: 30 },
    { text: 'SCORE', font: `700 13px ${FONT}`, y: 330, color: 'rgba(255, 226, 170, 0.8)' },
    { text: run.score.toLocaleString('en-US'), font: `800 64px ${FONT}`, y: 386, color: '#ffe6a8' },
    { text: `${run.shards ?? 0} sunshards   ·   isle ${run.island + 1} of ${ISLANDS.length}   ·   ${formatTime(run.elapsed)} aloft`, font: `500 18px ${FONT}`, y: 434, color: 'rgba(205, 228, 248, 0.9)' },
    { text: bestLine(best), font: `600 15px ${FONT}`, y: 468, color: 'rgba(150, 198, 236, 0.9)' },
    { text: 'PRESS SPACE TO TRY AGAIN', font: `700 22px ${FONT}`, y: 548, color: '#ffffff' },
  ], 'rgba(7, 10, 28, 0.82)');
}

