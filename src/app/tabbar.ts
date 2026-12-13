// The bottom tab bar: Home, Plans (route pricing), Learn, Agents, Me. Always five links, never disabled.
// Funding is reached from "Get funded" in the top bar.
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";

export type Tab = "home" | "plans" | "learn" | "agents" | "me";
const TABS: Tab[] = ["home", "plans", "learn", "agents", "me"];
const HREF: Record<Tab, string> = { home: "#/home", plans: "#/pricing", learn: "#/learn", agents: "#/agents", me: "#/me" };

export function buildTabbar(nav: HTMLElement): void {
  nav.setAttribute("aria-label", t("nav.tabs.label"));
  nav.replaceChildren(
    ...TABS.map((tab) =>
      h(
        "a",
        { class: "tab", href: HREF[tab], "data-tab": tab, "data-testid": `tab-${tab}` },
        icon(tab),
        h("span", { class: "tab__label" }, t(`nav.${tab}`)),
        tab === "me" ? h("span", { class: "tab__badge" }) : null,
      ),
    ),
  );
}

/** Marks the current tab and sets the Me badge (count of Saved or Applying deadlines within 7 days). */
export function updateTabbar(nav: HTMLElement, current: Tab | null, badge: number): void {
  nav.querySelectorAll<HTMLAnchorElement>("a.tab").forEach((a) => {
    if (a.dataset["tab"] === current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
    if (a.dataset["tab"] === "me") {
      const el = a.querySelector<HTMLElement>(".tab__badge");
      if (el) {
        el.textContent = badge > 0 ? String(badge) : "";
        el.hidden = badge === 0;
      }
      if (badge > 0) a.setAttribute("aria-label", t("nav.me.badge", { count: badge }));
      else a.removeAttribute("aria-label");
    }
  });
}
