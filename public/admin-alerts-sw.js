// Notification delivery only. The worker does not intercept requests.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.to || "/admin", self.location.origin);
  if (target.origin !== self.location.origin || !/^\/admin(?:\/|$)/.test(target.pathname)) return;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const dashboard = windows.find(client => client.url === target.href) ??
      windows.find(client => /^\/admin(?:\/|$)/.test(new URL(client.url).pathname));
    if (dashboard) {
      const client = dashboard.url === target.href ? dashboard : await dashboard.navigate(target.href);
      if (client) {
        await client.focus();
        return;
      }
    }
    await self.clients.openWindow(target.href);
  })());
});
