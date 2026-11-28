// Keyboard and mouse input, translated into game actions. Arrow keys / A D switch lanes,
// Up / W / Space jumps, Down / S ducks; clicking or tapping the canvas jumps too, and every
// menu button is mouse/pointer driven, so the game answers to both keyboard and mouse as asked.

const KEY_ACTIONS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'duck',
  KeyS: 'duck',
};

export function createInput(canvas) {
  const listeners = { action: [], pointer: [] };

  function emitAction(action) {
    for (const fn of listeners.action) fn(action);
  }

  window.addEventListener('keydown', (event) => {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    event.preventDefault();
    emitAction(action);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    for (const fn of listeners.pointer) fn(x, y);
  });

  return {
    onAction(fn) {
      listeners.action.push(fn);
    },
    onPointer(fn) {
      listeners.pointer.push(fn);
    },
  };
}

export function hitTestButton(x, y, button) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}
