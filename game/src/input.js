// Keyboard and mouse. Held keys walk; a fresh Space, W or ArrowUp press is a jump (two in a row are
// the double jump), left click digs and right click places, 1 to 3 pick the block. One-shot presses
// (start, pause, restart) are queued as bit flags and taken once by the loop.
import { HOTBAR } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  let actions = 0;
  let slot = -1;
  let jumpPress = false;

  window.addEventListener('keydown', (event) => {
    const jump = ['Space', 'KeyW', 'ArrowUp'].includes(event.code);
    if (jump && !event.repeat) {
      jumpPress = true;
      actions |= ACTION_CONFIRM;
    }
    if (['Enter', 'NumpadEnter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (event.code === 'KeyR' && !event.repeat) actions |= ACTION_RESTART;
    if (/^Digit[1-9]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.dig = false;
    mouse.place = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 0) mouse.dig = true;
    if (event.button === 2) mouse.place = true;
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture?.(event.pointerId);
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.dig = false;
    if (event.button === 2) mouse.place = false;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.dig = false;
    mouse.place = false;
  });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jumpHeld() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeJump() {
      const taken = jumpPress;
      jumpPress = false;
      return taken;
    },
    takeSlot() {
      const taken = slot >= 0 && slot < HOTBAR.length ? slot : -1;
      slot = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    clearJump() {
      jumpPress = false;
    },
  };
}
