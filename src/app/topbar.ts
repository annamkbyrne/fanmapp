// The top bar inside the app (hidden on welcome and onboarding): the FANM Collective wordmark,
// "Funding" (the All programs directory), "Mentors" (the Village) and Menu, which opens a bottom sheet of more places.
import { isStandalone } from "../pwa/install.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";

export const WEBSITE = "https://fanmco.netlify.app/";

type Item = { key: string; href: string; external?: boolean; soon?: boolean; focusTarget?: string; browserOnly?: boolean };
export const MENU_ITEMS: readonly Item[] = [
  { key: "menu.scorecard", href: "#/scorecard" },
  { key: "menu.learn", href: "#/learn" },
  { key: "menu.village", href: "#/village" },
  { key: "menu.how", href: `${WEBSITE}#how`, external: true },
  { key: "menu.pricing", href: "#/pricing" },
  { key: "menu.faq", href: "#/faq" },
  // Opens Me at "Add Fanm to your home screen". Not shown inside the installed app.
  { key: "menu.getApp", href: "#/me", focusTarget: "me-install", browserOnly: true },
];

export function buildTopbar(bar: HTMLElement): void {
  const dialog = h("dialog", { class: "menu-sheet", id: "menu-sheet", "aria-labelledby": "menu-sheet-title", "data-testid": "menu-sheet" });
  const menuBtn = h("button", { type: "button", class: "topbar__menu", "aria-haspopup": "dialog", "aria-controls": "menu-sheet", "aria-expanded": "false", "data-testid": "menu-open" }, t("menu.open"));
  const close = () => dialog.close();
  const closeBtn = h("button", { type: "button", class: "btn btn--secondary btn--block menu-sheet__close", "data-testid": "menu-close", onclick: close }, t("common.close"));
  const list = h(
    "ul",
    { class: "menu-sheet__list" },
    MENU_ITEMS.filter((it) => !(it.browserOnly && isStandalone())).map((it) =>
      h(
        "li",
        null,
        it.soon
          ? h("span", { class: "menu-sheet__soon" }, t(it.key), h("span", { class: "ptag ptag--sample" }, t("menu.soon")))
          : h(
              "a",
              { class: "menu-sheet__link", href: it.href, "data-focus-target": it.focusTarget ?? null, target: it.external ? "_blank" : null, rel: it.external ? "noopener noreferrer" : null, onclick: it.external ? null : close },
              t(it.key),
              it.external ? h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`) : null,
              it.external ? icon("external") : null,
            ),
      ),
    ),
  );
  dialog.append(h("div", { class: "menu-sheet__grabber", "aria-hidden": "true" }), h("h2", { id: "menu-sheet-title", class: "sr-only" }, t("menu.title")), closeBtn, list);
  // A tap on the backdrop (outside the sheet) closes it, like a native sheet.
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      const ev = e as MouseEvent;
      if (ev.clientY < r.top || ev.clientY > r.bottom || ev.clientX < r.left || ev.clientX > r.right) close();
    }
  });
  dialog.addEventListener("close", () => {
    menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    menuBtn.focus();
  });
  menuBtn.addEventListener("click", () => {
    dialog.showModal();
    menuBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    closeBtn.focus();
  });

  bar.replaceChildren(
    h(
      "div",
      { class: "topbar__inner" },
      h("a", { class: "topbar__brand", href: "#/home", "data-testid": "topbar-home", "aria-label": t("menu.home.label") }, "FANM", h("em", null, " Collective")),
      h("a", { class: "topbar__funded", href: "#/funding/all", "data-testid": "topbar-funded" }, t("menu.getFunded")),
      h("a", { class: "topbar__funded topbar__mentors", href: "#/village", "data-testid": "topbar-mentors" }, t("menu.mentors")),
      menuBtn,
    ),
    dialog,
  );
}

/** Marks Funding or Mentors (Village) as current, and closes the menu when the screen changes. */
export function updateTopbar(bar: HTMLElement, routeName: string): void {
  const funded = bar.querySelector<HTMLAnchorElement>(".topbar__funded");
  if (funded) {
    if (routeName === "programs" || routeName === "funding") funded.setAttribute("aria-current", "page");
    else funded.removeAttribute("aria-current");
  }
  const mentors = bar.querySelector<HTMLAnchorElement>(".topbar__mentors");
  if (mentors) {
    if (["village", "mentors", "mentor", "pods", "pod"].includes(routeName)) mentors.setAttribute("aria-current", "page");
    else mentors.removeAttribute("aria-current");
  }
  const dialog = bar.querySelector<HTMLDialogElement>("dialog");
  if (dialog?.open) dialog.close();
}
