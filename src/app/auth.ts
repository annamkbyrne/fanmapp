// Accounts (ADR 0003): Sign in with Google runs entirely through /api/auth/*. The browser never sees a
// token: the session lives in HttpOnly cookies the server sets. Here we only ask "who is signed in?",
// open the "Create your account" sheet, read the ?auth= result she comes back with, and sign out.
import { announce } from "./chrome.ts";
import { h } from "./dom.ts";
import { t } from "./i18n.ts";

export type AuthUser = { email: string | null; name: string | null };
export type AuthState =
  | { status: "off" } // accounts aren't set up on this deploy: the app stays open
  | { status: "out" } // accounts are on and she isn't signed in: the app is locked to the welcome screen
  | { status: "in"; user: AuthUser };

export type AuthNext = "onboarding" | "plan" | "pricing" | "me" | "home";

// The last answer, remembered on this device (just "in" or "out", no token or email) so the app still opens
// offline for someone who signed in, and stays locked offline for someone who didn't.
const REMEMBER_KEY = "fanm.auth.v1";
function remember(status: "in" | "out"): void {
  try { localStorage.setItem(REMEMBER_KEY, status); } catch { /* private mode: fine */ }
}
function remembered(): AuthState {
  try {
    const v = localStorage.getItem(REMEMBER_KEY);
    if (v === "in") return { status: "in", user: { email: null, name: null } };
    if (v === "out") return { status: "out" };
  } catch { /* fall through */ }
  return { status: "off" };
}

let cached: Promise<AuthState> | null = null;
let known: AuthState | null = null;

async function load(): Promise<AuthState> {
  try {
    const res = await fetch("/api/auth/me", { credentials: "same-origin", headers: { accept: "application/json" }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return remembered(); // Supabase or the function is briefly down
    const body = (await res.json()) as { configured?: boolean; signedIn?: boolean; user?: { email?: unknown; name?: unknown } };
    if (!body.configured) return { status: "off" };
    if (!body.signedIn) { remember("out"); return { status: "out" }; }
    remember("in");
    const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : null);
    return { status: "in", user: { email: str(body.user?.email), name: str(body.user?.name) } };
  } catch {
    return remembered(); // offline
  }
}

/** Who is signed in. One request per page load; `fresh` asks again. */
export function getAuth(fresh = false): Promise<AuthState> {
  if (fresh || !cached) cached = load().then((s) => (known = s));
  return cached;
}

/** True when accounts are on and she isn't signed in: every screen but welcome is closed. Read after getAuth() settles. */
export function signInRequired(): boolean {
  return known?.status === "out";
}

export function signInHref(next: AuthNext, plan?: string): string {
  const q = new URLSearchParams({ next });
  if (plan) q.set("plan", plan);
  return `/api/auth/google?${q.toString()}`;
}

type AuthReturn = { outcome: "ok" | "failed"; plan: string | null; route: string };
let pending: AuthReturn | null = null;

/** Called once at boot, before the router tidies the address: "#/plan?auth=ok&plan=free". */
export function captureAuthReturn(hash: string = location.hash): void {
  const i = hash.indexOf("?");
  if (i < 0) return;
  const q = new URLSearchParams(hash.slice(i + 1));
  const auth = q.get("auth");
  if (auth !== "ok" && auth !== "failed") return;
  pending = { outcome: auth, plan: q.get("plan"), route: hash.slice(0, i).replace(/^#\/?/, "") };
  if (auth === "ok") cached = null; // she just signed in: ask again
}

/** The sign-in result for this screen, once. */
export function takeAuthReturn(route?: string): { outcome: "ok" | "failed"; plan: string | null } | null {
  if (!pending || (route !== undefined && pending.route !== route)) return null;
  const { outcome, plan } = pending;
  pending = null;
  return { outcome, plan };
}

export async function signOut(): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      known = { status: "out" };
      cached = Promise.resolve(known);
      remember("out");
    }
    return res.ok;
  } catch {
    return false;
  }
}

/** The "Create your account" sheet. Google sign-in is required to use the app; "Not now" just closes it and she stays on welcome. */
export function openSignIn(opts: { opener: HTMLElement | null; next: AuthNext; plan?: string; onSkip(): void }): void {
  const dialog = h("dialog", { class: "sheet sheet--confirm glass glass--sheet", "aria-labelledby": "signin-title", "aria-describedby": "signin-body", "data-testid": "signin-sheet" });
  let skipped = false;
  const google = h(
    "a",
    { class: "btn btn--primary btn--google", href: signInHref(opts.next, opts.plan), "data-testid": "signin-google", onclick: () => announce(t("auth.opening")) },
    googleMark(),
    t("auth.google"),
  );
  const later = h("button", { type: "button", class: "btn btn--secondary", "data-testid": "signin-later", onclick: () => { skipped = true; dialog.close(); } }, t("auth.later"));
  dialog.append(
    h("span", { class: "sheet__grabber", "aria-hidden": "true" }),
    h(
      "div",
      { class: "sheet__body" },
      h("h2", { id: "signin-title", class: "sheet__title" }, t("auth.title")),
      h("p", { id: "signin-body" }, t("auth.body")),
      h("div", { class: "stack" }, google, later),
      h("p", { class: "hint" }, t("auth.privacy")),
    ),
  );
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (skipped) opts.onSkip();
    else if (opts.opener?.isConnected) opts.opener.focus();
  });
  document.body.appendChild(dialog);
  dialog.showModal();
  google.focus();
}

// Google's "G" in its four colours, drawn inline (img-src stays 'self' data:). Decorative: the label says Google.
function googleMark(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "btn__google-mark");
  const paths: [string, string][] = [
    ["#EA4335", "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"],
    ["#4285F4", "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"],
    ["#FBBC05", "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"],
    ["#34A853", "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"],
  ];
  for (const [fill, d] of paths) {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("fill", fill);
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}
