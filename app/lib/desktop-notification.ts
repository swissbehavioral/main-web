const title = "Swiss Behavioral Health";
const icon = "/logos/SBH_Isotipo_Color.svg";

export async function showDesktopNotification({
  body, tag, to, onClick,
}: {
  body: string;
  tag?: string;
  to: string;
  onClick: () => void;
}) {
  if (!window.isSecureContext || !("Notification" in window) || Notification.permission !== "granted") {
    throw new Error("Notification permission unavailable");
  }

  if ("serviceWorker" in navigator) {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const register = async () => {
        const registration = await navigator.serviceWorker.register("/admin-alerts-sw.js", { scope: "/admin" });
        return registration.active ? registration : navigator.serviceWorker.ready;
      };
      const registration = await Promise.race([
        register(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => reject(new Error("Notification worker did not activate")), 4000);
        }),
      ]);
      await registration.showNotification(title, { body, tag, icon, data: { to } });
      return;
    } catch {
      // The page notification can still work when service workers are blocked.
    } finally {
      clearTimeout(timeout);
    }
  }

  await new Promise<void>((resolve, reject) => {
    const notification = new Notification(title, { body, tag, icon });
    const timeout = setTimeout(() => {
      notification.close();
      reject(new Error("Browser did not report showing the notification"));
    }, 4000);
    notification.onshow = () => {
      clearTimeout(timeout);
      resolve();
    };
    notification.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("Browser could not display the notification"));
    };
    notification.onclick = () => {
      window.focus();
      onClick();
      notification.close();
    };
  });
}
