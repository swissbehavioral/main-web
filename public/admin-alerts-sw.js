// Notification delivery only. The worker does not intercept requests.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.to || "/admin", self.location.origin);
  if (target.origin !== self.location.origin || !/^\/admin(?:\/|$)/.test(target.pathname)) return;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Never navigate away from another tab’s in-progress edits or reply.
      const dashboard = windows.find((client) => client.url === target.href);
      if (dashboard) {
        await dashboard.focus();
        return;
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
