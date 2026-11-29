// Ember Clash — keyboard input for two players on one keyboard, with a
// short input buffer so an attack pressed a moment early still comes out.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

const BUFFER_WINDOW = 0.14;

export function createInput() {
  const down = new Set();
  const pressed = []; // { action, player, at } — consumed once, expires fast
  let now = 0;

  function actionOf(code, player) {
    const map = player === 0 ? P1_KEYS : P2_KEYS;
    for (const [action, key] of Object.entries(map)) {
      if (key === code) return action;
    }
    return null;
  }

  return {
    tick(dt) {
      now += dt;
      for (let i = pressed.length - 1; i >= 0; i -= 1) {
        if (now - pressed[i].at > BUFFER_WINDOW) pressed.splice(i, 1);
      }
    },
    keyDown(code) {
      if (code.startsWith('Arrow') || code === 'Space') {
        // Keep the page from scrolling while fighting.
      }
      if (down.has(code)) return null;
      down.add(code);
      const a0 = actionOf(code, 0);
      const a1 = actionOf(code, 1);
      if (a0) pressed.push({ action: a0, player: 0, at: now });
      if (a1) pressed.push({ action: a1, player: 1, at: now });
      return code;
    },
    keyUp(code) {
      down.delete(code);
    },
    held(player, action) {
      const map = player === 0 ? P1_KEYS : P2_KEYS;
      return down.has(map[action]);
    },
    // Take the oldest buffered press for this player, if any.
    takePress(player) {
      for (let i = 0; i < pressed.length; i += 1) {
        if (pressed[i].player === player) return pressed.splice(i, 1)[0];
      }
      return null;
    },
    peekPress(player) {
      return pressed.find((p) => p.player === player) ?? null;
    },
    clear() {
      down.clear();
      pressed.length = 0;
    },
  };
}
