// Install helpers. No UI and no user-facing strings: the app decides what to show.
// iOS has no install prompt (Share > Add to Home Screen); Android Chrome fires beforeinstallprompt.

export const INSTALL_DISMISSED_KEY = "fanm.installDismissedAt.v1";
export const SNOOZE_DAYS = 30;
const DAY_MS = 86_400_000;

type DeferredPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type PromptResult = "accepted" | "dismissed" | "unavailable";
export type InstallUi = "none" | "android-button" | "ios-steps";

// ---------- pure helpers (unit tested) ----------

/** True while the dismissal is under SNOOZE_DAYS old. A missing, bad or future date is not a snooze. */
export function isSnoozed(dismissedAtIso: string | null | undefined, nowMs: number): boolean {
  if (!dismissedAtIso) return false;
  const t = Date.parse(dismissedAtIso);
  if (Number.isNaN(t)) return false;
  const age = nowMs - t;
  return age >= 0 && age < SNOOZE_DAYS * DAY_MS;
}

export type UaInfo = { ua: string; platform?: string; maxTouchPoints?: number };

/** iPhone, iPod, iPad, and iPadOS (which reports as a Mac with touch). */
export function isIOSDevice(i: UaInfo): boolean {
  if (/iPhone|iPad|iPod/.test(i.ua)) return true;
  return i.platform === "MacIntel" && (i.maxTouchPoints ?? 0) > 1;
}

/** Safari itself, not Chrome/Firefox/Edge/Opera on iOS (those carry CriOS, FxiOS, EdgiOS, OPiOS). */
export function isIOSSafari(i: UaInfo): boolean {
  if (!isIOSDevice(i)) return false;
  return /Safari/.test(i.ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\//.test(i.ua);
}

export type InstallState = {
  standalone: boolean;
  canPrompt: boolean;
  ios: boolean;
  sawValue: boolean; // she has seen value (for example Scorecard results or her first save)
  dismissedAt: string | null;
  now: number;
};

/** What the app should offer right now. Never on first paint, never when installed or snoozed. */
export function installUi(s: InstallState): InstallUi {
  if (s.standalone || !s.sawValue || isSnoozed(s.dismissedAt, s.now)) return "none";
  if (s.canPrompt) return "android-button";
  if (s.ios) return "ios-steps";
  return "none";
}

// ---------- browser glue ----------

let deferred: DeferredPrompt | null = null;
const listeners = new Set<() => void>();
let inited = false;
const notify = () => listeners.forEach((cb) => cb());

function readDismissed(): string | null {
  try {
    return window.localStorage.getItem(INSTALL_DISMISSED_KEY);
  } catch {
    return null;
  }
}

/** Starts listening for beforeinstallprompt. Runs on import in a browser; safe to call again. */
export function initInstall(): void {
  if (inited || typeof window === "undefined") return;
  inited = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // hold it for our own button
    deferred = e as DeferredPrompt;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

/** Already running as an installed app (Android/desktop display-mode, or iOS navigator.standalone). */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mq = typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches;
  return mq || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isIOS(): boolean {
  return typeof navigator !== "undefined" && isIOSDevice({ ua: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints });
}

export function isIOSSafariBrowser(): boolean {
  return typeof navigator !== "undefined" && isIOSSafari({ ua: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints });
}

export function canPrompt(): boolean {
  return deferred !== null;
}

/** Call from her tap only. The browser allows one use per event. */
export async function prompt(): Promise<PromptResult> {
  const d = deferred;
  if (!d) return "unavailable";
  deferred = null;
  notify();
  try {
    await d.prompt();
    const { outcome } = await d.userChoice;
    if (outcome === "dismissed") dismissInstall();
    return outcome;
  } catch {
    return "unavailable";
  }
}

/** Records "not now" so the helper stays quiet for SNOOZE_DAYS. */
export function dismissInstall(now: number = Date.now()): void {
  try {
    window.localStorage.setItem(INSTALL_DISMISSED_KEY, new Date(now).toISOString());
  } catch {
    // Storage blocked: she may see the helper again sooner. Not worth failing over.
  }
}

/** Convenience: gathers the live inputs and decides. */
export function currentInstallUi(sawValue: boolean): InstallUi {
  return installUi({
    standalone: isStandalone(),
    canPrompt: canPrompt(),
    ios: isIOS(),
    sawValue,
    dismissedAt: readDismissed(),
    now: Date.now(),
  });
}

/** Re-render hook: fires when the prompt arrives or the app is installed. Returns an unsubscribe. */
export function onInstallChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

initInstall();
