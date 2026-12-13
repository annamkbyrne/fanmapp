// Shared UI pieces: match card, badges, deadline text, states, choice rows, footer.
import type { Fit, Listing, MatchResult } from "../shared/types.ts";
import { deadlineInfo, formatDate } from "./logic.ts";
import { h, icon, nextId } from "./dom.ts";
import { t } from "./i18n.ts";
import { announce, offlineBanner } from "./chrome.ts";
import type { ShortlistStage } from "../shared/types.ts";

/** Visually hidden text (also used for punctuation that gives links a good spoken name). */
export function srOnly(text: string): HTMLElement {
  return h("span", { class: "sr-only" }, text);
}

export function fitBadge(fit: Fit): HTMLElement {
  return h(
    "span",
    { class: `badge badge--${fit}` },
    icon(fit === "eligible" ? "check-circle" : "info"),
    t(fit === "eligible" ? "fit.eligible" : "fit.check"),
  );
}

const STAGE_ICON: Record<ShortlistStage, string> = {
  saved: "bookmark",
  applying: "edit",
  submitted: "send",
  funded: "check-circle",
  declined: "x-circle",
};
export function stageIcon(stage: ShortlistStage): SVGSVGElement {
  return icon(STAGE_ICON[stage]);
}

/** The deadline in words, with urgency in words too ("Closes in 3 days" plus a clock). Never colour alone. */
export function deadlineLines(deadline: string, today: string): HTMLElement[] {
  const info = deadlineInfo(deadline, today);
  if (info.kind === "rolling") return [h("span", { class: "deadline" }, t("listing.deadline.rolling"))];
  if (info.kind === "unknown") return [h("span", { class: "deadline" }, t("listing.fact.unknown"))];
  const lines = [h("span", { class: "deadline" }, t("listing.deadline.on", { date: formatDate(info.iso, today) }))];
  if (info.days === 0) lines.push(h("span", { class: "deadline deadline--soon" }, icon("clock"), t("listing.deadline.today")));
  else if (info.days > 0 && info.days <= 7) {
    lines.push(h("span", { class: "deadline deadline--soon" }, icon("clock"), t("listing.deadline.soon", { days: info.days })));
  }
  return lines;
}

/** One <li> with one link around the whole card (one 44px+ target). Its name comes from the visible text. */
export function matchCard(m: MatchResult, today: string, level: 2 | 3 = 3): HTMLElement {
  const l = m.listing;
  return h(
    "li",
    { class: "card match-card", "data-testid": "match-card" },
    h(
      "a",
      { class: "match-card__link", href: `#/listing/${encodeURIComponent(l.id)}`, "data-focus-key": `card:${l.id}` },
      fitBadge(m.fit),
      srOnly(". "),
      h(level === 2 ? "h2" : "h3", { class: "match-card__name" }, l.name),
      srOnly(", "),
      h("span", { class: "match-card__funder" }, l.provider),
      srOnly(". "),
      h("span", { class: "match-card__deadline" }, deadlineLines(l.deadline, today)),
      icon("chevron-right"),
    ),
  );
}

export function skeletonCards(n: number): HTMLElement[] {
  return Array.from({ length: n }, () =>
    h("li", { class: "card skeleton-card", "aria-hidden": "true" }, h("span", { class: "skeleton skeleton--line" }), h("span", { class: "skeleton skeleton--title" }), h("span", { class: "skeleton skeleton--line" })),
  );
}

export function skeletonLines(n: number): HTMLElement {
  return h("div", { "aria-hidden": "true" }, Array.from({ length: n }, () => h("span", { class: "skeleton skeleton--line skeleton--block" })));
}

export function pageFooter(): HTMLElement {
  return h(
    "footer",
    { class: "page-footer" },
    h("a", { class: "btn btn--text", href: "#/me", "data-focus-target": "me-help" }, t("footer.help")),
    h("p", { class: "privacy-line" }, icon("lock"), t("privacy.savedOnPhone")),
  );
}

/** Heading + optional offline banner. Returns the h1 (focusable). */
export function pageHeading(text: string): HTMLHeadingElement {
  return h("h1", { class: "page-title", tabindex: "-1" }, text);
}

export function banner(): HTMLElement {
  return offlineBanner();
}

export function linkButton(href: string, label: string, primary = false): HTMLAnchorElement {
  return h("a", { class: primary ? "btn btn--primary" : "btn btn--secondary", href }, label);
}

export function emptyState(opts: { title: string; body: string; action?: Node; extra?: Node }): HTMLElement {
  return h("div", { class: "card state" }, h("p", { class: "state__title" }, opts.title), h("p", null, opts.body), opts.action, opts.extra);
}

export function errorState(opts: { title: string; body: string; onRetry: () => void }): HTMLElement {
  return h(
    "div",
    { class: "card state state--error" },
    h("p", { class: "state__title" }, icon("info"), opts.title),
    h("p", null, opts.body),
    h("button", { type: "button", class: "btn btn--primary", onclick: () => {
      // The button is about to be replaced by a skeleton: keep focus on the screen's heading and say what is happening.
      document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
      announce(t("state.loading"));
      opts.onRetry();
    } }, t("common.tryAgain")),
  );
}

// ---- choice rows: the whole 56px row is the label ----
export function choiceRow(opts: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  label: string;
  hint?: string;
  checked?: boolean;
  onChange?: (input: HTMLInputElement) => void;
}): HTMLLabelElement {
  const input = h("input", { type: opts.type, name: opts.name, value: opts.value, checked: opts.checked === true });
  if (opts.onChange) {
    const cb = opts.onChange;
    input.addEventListener("change", () => cb(input));
  }
  return h(
    "label",
    { class: "choice" },
    input,
    h("span", { class: "choice__text" }, h("span", { class: "choice__label" }, opts.label), opts.hint ? h("span", { class: "choice__hint" }, opts.hint) : null),
  );
}

export function fieldError(id: string): HTMLElement {
  const p = h("p", { class: "field-error", id });
  p.hidden = true;
  return p;
}

/** Sets a heading's text. If it has focus, refocus it so a screen reader reads the new name. */
export function renameHeading(h1: HTMLElement, text: string): void {
  const had = document.activeElement === h1;
  h1.textContent = text;
  if (had) {
    h1.blur();
    h1.focus({ preventScroll: true });
  }
}

/** Hides an error AND empties it, so a stale message never stays in aria-describedby. */
export function hideError(el: HTMLElement): void {
  el.textContent = "";
  el.hidden = true;
}

export function newId(prefix: string): string {
  return nextId(prefix);
}

export function isHttps(url: string): boolean {
  return /^https:\/\//i.test(url);
}

export function listingFunder(l: Listing): string {
  return l.provider;
}
