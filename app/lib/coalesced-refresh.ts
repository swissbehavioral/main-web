/** Coalesce requests while a refresh is in flight, then run once more with current state. */
export function coalescedRefresh(refresh: () => Promise<void>) {
  let running = false, requested = false, stopped = false;
  async function request() {
    if (stopped) return;
    if (running) { requested = true; return; }
    running = true;
    try {
      do {
        requested = false;
        await refresh();
      } while (requested && !stopped);
    } finally {
      running = false;
    }
  }
  return { request, stop() { stopped = true; requested = false; } };
}
