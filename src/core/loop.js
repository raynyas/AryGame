export function createLoop(onFrame) {
  let rafId = null;
  let previous = 0;
  let active = false;

  function tick(timestamp) {
    if (!active) return;
    const delta = previous ? Math.min((timestamp - previous) / 1000, 0.05) : 0;
    previous = timestamp;
    onFrame(delta);
    rafId = requestAnimationFrame(tick);
  }

  return {
    start() {
      if (active) return;
      active = true;
      previous = 0;
      rafId = requestAnimationFrame(tick);
    },

    stop() {
      active = false;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
    },

    get running() {
      return active;
    },

    destroy() {
      this.stop();
    },
  };
}
