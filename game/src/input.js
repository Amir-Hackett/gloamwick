// Mouse and keyboard in, a queue of plain events out, in the game's 1280x720 coordinates. The
// screens decide what a click or key means; this file only collects them so none is lost.

export function createInput(canvas, toLogical) {
  const queue = [];
  const pointer = { x: -1, y: -1, down: false };

  function place(event) {
    const point = toLogical(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
  }

  canvas.addEventListener('pointerdown', (event) => {
    place(event);
    pointer.down = true;
    canvas.setPointerCapture?.(event.pointerId);
    queue.push({ type: 'down', x: pointer.x, y: pointer.y, button: event.button });
  });
  canvas.addEventListener('pointermove', (event) => {
    place(event);
  });
  canvas.addEventListener('pointerup', (event) => {
    place(event);
    pointer.down = false;
    queue.push({ type: 'up', x: pointer.x, y: pointer.y, button: event.button });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    queue.push({ type: 'key', key });
    if (['Enter', 'Escape', 'Tab', ' ', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
  });

  return {
    pointer,
    /** Every event since the last call, oldest first. */
    takeEvents() {
      return queue.splice(0, queue.length);
    },
  };
}

/** The topmost hit region under a point, or null. Regions pushed later are on top. */
export function regionAt(hits, x, y) {
  for (let index = hits.length - 1; index >= 0; index -= 1) {
    const hit = hits[index];
    if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit;
  }
  return null;
}
