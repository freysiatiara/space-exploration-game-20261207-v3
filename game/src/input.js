// Keyboard and mouse input. Keys are tracked by code so layouts do not
// matter; a mouse click pings the map at that world position.
export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    // A world position the player pinged with the mouse, or null.
    ping: null,
    pingAt: 0,
    up: () => keys.has('KeyW') || keys.has('ArrowUp'),
    down: () => keys.has('KeyS') || keys.has('ArrowDown'),
    left: () => keys.has('KeyA') || keys.has('ArrowLeft'),
    right: () => keys.has('KeyD') || keys.has('ArrowRight'),
    drill: () => keys.has('KeyE'),
    brake: () => keys.has('Space'),
    anyKey: () => keys.size > 0,
  };
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.ping = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
    input.pingAt = performance.now();
  });
  return input;
}
