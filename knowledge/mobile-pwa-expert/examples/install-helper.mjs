// Decides which install UI to show. Inputs are plain values so it is testable; the page gathers them.
export const DISMISS_COOLDOWN_DAYS = 14;

/**
 * @param {{ standalone: boolean, hasDeferredPrompt: boolean, isIOS: boolean, sawValue: boolean,
 *           dismissedAt?: number|null, now: number }} s
 * @returns {"none"|"android-button"|"ios-instructions"}
 */
export function installUi(s) {
  if (s.standalone) return "none";                         // already installed (display-mode: standalone / navigator.standalone)
  if (!s.sawValue) return "none";                          // only after Scorecard results, never on first paint
  if (s.dismissedAt && s.now - s.dismissedAt < DISMISS_COOLDOWN_DAYS * 86_400_000) return "none";
  if (s.hasDeferredPrompt) return "android-button";        // beforeinstallprompt was captured; call prompt() on tap
  if (s.isIOS) return "ios-instructions";                  // no prompt API on iOS: Share → Add to Home Screen
  return "none";
}

// Browser glue (not run in tests):
// let deferred = null;
// addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; render(); });
// const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
// button.onclick = async () => { deferred.prompt(); const { outcome } = await deferred.userChoice; deferred = null; track(outcome); };
