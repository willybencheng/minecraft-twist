// The sky: a dusk gradient, a low sun, two parallax layers of clouds and a scatter of early stars,
// all drifting slowly as the camera moves so the islands feel like they hang in something vast.
import { VIEW } from './config.js';
import { createRandom } from './random.js';

export function createBackdrop(seed) {
  const rand = createRandom((seed ^ 0x9e3779b9) | 0);
  const clouds = Array.from({ length: 22 }, () => ({
    x: rand() * 2600,
    y: -260 + rand() * 1500,
    scale: 0.55 + rand() * 1.5,
    alpha: 0.08 + rand() * 0.22,
    depth: 0.22 + rand() * 0.3,
    speed: 2 + rand() * 8,
    warm: rand(),
  }));
  const stars = Array.from({ length: 70 }, () => ({
    x: rand() * VIEW.width,
    y: rand() * VIEW.height * 0.55,
    r: 0.6 + rand() * 1.4,
    phase: rand() * 6.28,
    rate: 0.6 + rand() * 1.8,
  }));
  let sky = null;

  function drawSky(g) {
    if (!sky) {
      sky = g.createLinearGradient(0, 0, 0, VIEW.height);
      sky.addColorStop(0, '#050819');
      sky.addColorStop(0.2, '#141f4e');
      sky.addColorStop(0.38, '#33498c');
      sky.addColorStop(0.53, '#6d6cb0');
      sky.addColorStop(0.64, '#c78f90');
      sky.addColorStop(0.73, '#f0a878');
      sky.addColorStop(0.86, '#6a4a72');
      sky.addColorStop(1, '#191330');
    }
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawSun(g, camera) {
    const x = VIEW.width * 0.72 - camera.x * 0.05;
    const y = VIEW.height * 0.62 - camera.y * 0.06;
    const halo = g.createRadialGradient(x, y, 20, x, y, 380);
    halo.addColorStop(0, 'rgba(255, 238, 198, 0.75)');
    halo.addColorStop(0.18, 'rgba(255, 214, 158, 0.35)');
    halo.addColorStop(0.55, 'rgba(255, 186, 134, 0.10)');
    halo.addColorStop(1, 'rgba(255, 186, 134, 0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const disc = g.createRadialGradient(x, y, 4, x, y, 72);
    disc.addColorStop(0, '#fffdf2');
    disc.addColorStop(0.72, '#ffecc4');
    disc.addColorStop(1, 'rgba(255, 228, 178, 0)');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(x, y, 72, 0, Math.PI * 2);
    g.fill();
  }

  function drawStars(g, time) {
    for (const star of stars) {
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * star.rate + star.phase));
      g.fillStyle = `rgba(220, 236, 255, ${0.55 * twinkle})`;
      g.beginPath();
      g.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      g.fill();
    }
  }

  function puff(g, x, y, r, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, r * 2.1, r * 0.85, 0, 0, Math.PI * 2);
    g.fill();
  }

  function drawClouds(g, camera, time) {
    for (const cloud of clouds) {
      const span = 2600;
      const drift = (cloud.x - camera.x * cloud.depth + time * cloud.speed) % span;
      const x = ((drift + span) % span) - 460;
      const y = cloud.y - camera.y * cloud.depth * 0.55;
      if (x < -520 || x > VIEW.width + 420 || y < -260 || y > VIEW.height + 200) continue;
      const s = cloud.scale;
      const body = cloud.warm > 0.55 ? `rgba(255, 229, 210, ${cloud.alpha})` : `rgba(226, 236, 255, ${cloud.alpha})`;
      const shade = `rgba(112, 122, 180, ${cloud.alpha * 0.42})`;
      puff(g, x, y + 12 * s, 42 * s, shade);
      puff(g, x - 54 * s, y + 16 * s, 30 * s, shade);
      puff(g, x + 58 * s, y + 18 * s, 32 * s, shade);
      puff(g, x, y, 34 * s, body);
      puff(g, x - 52 * s, y + 6 * s, 26 * s, body);
      puff(g, x + 50 * s, y + 4 * s, 28 * s, body);
      puff(g, x + 98 * s, y + 12 * s, 20 * s, body);
      puff(g, x - 96 * s, y + 14 * s, 19 * s, body);
      puff(g, x + 20 * s, y - 8 * s, 22 * s, body);
    }
  }

  /** A slow sea of far clouds below the islands, so the drop reads as depth and not empty paint. */
  function drawCloudSea(g, camera, time) {
    for (let i = 0; i < 8; i += 1) {
      const span = 2100;
      const drift = (i * 317 - camera.x * 0.07 + time * (2 + i * 0.6)) % span;
      const x = ((drift + span) % span) - 340;
      const y = VIEW.height * 0.84 + (i % 3) * 38 - camera.y * 0.05;
      g.fillStyle = `rgba(255, 212, 196, ${0.05 + (i % 3) * 0.012})`;
      g.beginPath();
      g.ellipse(x, y, 280 + (i % 4) * 55, 42, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x + 190, y + 22, 170, 28, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawHaze(g) {
    const haze = g.createLinearGradient(0, VIEW.height * 0.55, 0, VIEW.height);
    haze.addColorStop(0, 'rgba(255, 196, 148, 0)');
    haze.addColorStop(1, 'rgba(255, 176, 132, 0.22)');
    g.fillStyle = haze;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const vignette = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.78);
    vignette.addColorStop(0, 'rgba(6, 8, 24, 0)');
    vignette.addColorStop(1, 'rgba(6, 8, 24, 0.42)');
    g.fillStyle = vignette;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function draw(g, camera, time) {
    drawSky(g);
    drawStars(g, time);
    drawSun(g, camera);
    drawClouds(g, camera, time);
    drawCloudSea(g, camera, time);
    drawHaze(g);
  }

  return { draw };
}
