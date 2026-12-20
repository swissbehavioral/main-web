export function chatReconnect(connect: () => Promise<() => void>) {
  let stopped = false, connecting = false, unsubscribe: (() => void) | undefined;
  return {
    async retry() {
      if (stopped || connecting || unsubscribe) return;
      connecting = true;
      try {
        const close = await connect();
        if (stopped) close();
        else unsubscribe = close;
      } catch {
        // Polling continues; the next refresh can retry the subscription.
      } finally {
        connecting = false;
      }
    },
    stop() {
      stopped = true;
      unsubscribe?.();
    },
  };
}
