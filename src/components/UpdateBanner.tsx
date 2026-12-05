import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Registers the service worker and shows "New version available · Reload" once a
 * new deploy has downloaded. Checks for updates at launch, whenever the app comes
 * back on screen (phones often resume an app instead of restarting it), and hourly.
 * The parent decides when it may show, so it never appears mid-workout.
 */
export function UpdateBanner({ allowed }: { allowed: boolean }) {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => {
        if (navigator.onLine) reg.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
      setInterval(check, 60 * 60 * 1000);
    },
  });

  if (!needRefresh || !allowed) return null;

  return (
    <div role="status" className="update-banner">
      <span>New version available</span>
      <button onClick={() => updateServiceWorker(true)}>Reload</button>
    </div>
  );
}
