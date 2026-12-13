// Registers the service worker and exposes the "new version available" flow.
// No UI here: the app shows a toast from onUpdateAvailable and calls applyUpdate on tap.

type Listener = () => void;

const listeners = new Set<Listener>();
let registration: ServiceWorkerRegistration | null = null;
let waiting: ServiceWorker | null = null;
let reloading = false;
let started = false;

function setWaiting(w: ServiceWorker | null): void {
  waiting = w;
  if (w) listeners.forEach((cb) => cb());
}

/** True only on HTTPS or localhost, in a browser with service workers. */
export function canRegister(): boolean {
  return typeof window !== "undefined" && window.isSecureContext === true && "serviceWorker" in navigator;
}

/** Call once at startup. Registers after load so it never competes with first paint. */
export function registerServiceWorker(): void {
  if (started || !canRegister()) return;
  started = true;
  const go = () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        registration = reg;
        // A worker may already be waiting from an earlier visit.
        if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const sw = reg.installing;
          if (!sw) return;
          sw.addEventListener("statechange", () => {
            // "installed" with an existing controller means this is an update, not the first install.
            if (sw.state === "installed" && navigator.serviceWorker.controller) setWaiting(sw);
          });
        });
      })
      .catch(() => {
        // Offline support is an extra; the app works without it.
      });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration?.update().catch(() => {});
    });
  };
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
}

/** Subscribe to "a new version is ready". Fires at once if one is already waiting. Returns an unsubscribe. */
export function onUpdateAvailable(cb: Listener): () => void {
  listeners.add(cb);
  if (waiting) queueMicrotask(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Activate the waiting worker, then reload once it takes control. Call from her tap on "Update". */
export function applyUpdate(): void {
  if (!waiting || !canRegister()) return;
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    },
    { once: true },
  );
  waiting.postMessage({ type: "SKIP_WAITING" });
}
