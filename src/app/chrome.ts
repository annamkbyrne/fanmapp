// Persistent status regions, toasts and the offline banner. The regions live in index.html so they
// exist before any text changes (WCAG 4.1.3). The token stream never goes through here.
import { h } from "./dom.ts";
import { t } from "./i18n.ts";

function region(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing from index.html`);
  return el;
}

/** Short polite announcement (Saved, Moved, counts, Answer ready). Never moves focus. */
export function announce(message: string): void {
  const el = region("status");
  el.textContent = "";
  // A tick between clearing and setting makes screen readers repeat identical messages.
  window.setTimeout(() => {
    el.textContent = message;
  }, 50);
}

export function showToast(opts: { message: string; actionLabel?: string; onAction?: () => void }): void {
  const el = region("toast-region");
  const children: Node[] = [h("span", { class: "toast__text" }, opts.message)];
  if (opts.actionLabel && opts.onAction) {
    const action = opts.onAction;
    children.push(
      h("button", { type: "button", class: "btn btn--text", onclick: () => action() }, opts.actionLabel),
    );
  }
  el.replaceChildren(h("div", { class: "toast glass glass--card" }, children));
}

export function clearToast(): void {
  region("toast-region").replaceChildren();
}

/** "New version available" with Refresh and Close. Stays until used or closed. */
export function showUpdateToast(onRefresh: () => void): void {
  const el = region("update-region");
  el.replaceChildren(
    h(
      "div",
      { class: "toast glass glass--card" },
      h("span", { class: "toast__text" }, t("shell.update.message")),
      h("button", { type: "button", class: "btn btn--primary btn--small", onclick: onRefresh }, t("shell.update.action")),
      h("button", { type: "button", class: "btn btn--text", onclick: () => el.replaceChildren() }, t("common.close")),
    ),
  );
}

// ---- offline banner ----
const banners = new Set<HTMLElement>();

export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** One banner per screen. It is present in the DOM and shown or hidden as the connection changes. */
export function offlineBanner(): HTMLElement {
  const el = h("p", { class: "banner", role: "status" }, h("span", null, t("state.offline.banner")));
  el.hidden = !isOffline();
  banners.add(el);
  return el;
}

export function forgetBanners(): void {
  banners.clear();
}

export function refreshBanners(): void {
  for (const b of banners) b.hidden = !isOffline();
}
