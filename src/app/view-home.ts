// Home: top matches, the install card (after she has saved something), and one task for this week.
import { match, isoDateLocal } from "../shared/matcher.ts";
import { currentInstallUi, dismissInstall, onInstallChange, prompt } from "../pwa/install.ts";
import { banner, emptyState, errorState, linkButton, matchCard, pageFooter, pageHeading, skeletonCards } from "./components.ts";
import type { View } from "./ctx.ts";
import { getGuides, getListings } from "./data.ts";
import { h } from "./dom.ts";
import { t } from "./i18n.ts";
import { sortForHome, weekTask } from "./logic.ts";

export const viewHome: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  const profile = ctx.store.readProfile();
  const shortlist = ctx.store.readShortlist();

  const h1 = pageHeading(t("home.title"));
  const installSlot = h("div", { class: "install-slot" });
  const matchesBlock = h("div");
  const list = h("ul", { class: "card-list", "aria-label": t("home.matches.title"), "aria-busy": "true" }, skeletonCards(3));
  matchesBlock.append(list);

  // ---- install card (non-modal) ----
  const renderInstall = () => {
    const ui = currentInstallUi(shortlist.length > 0);
    if (ui === "none") return installSlot.replaceChildren();
    const primary =
      ui === "android-button"
        ? h("button", { type: "button", class: "btn btn--primary", onclick: () => void prompt() }, t("me.install.android.cta"))
        : h("a", { class: "btn btn--primary", href: "#/me", "data-focus-target": "me-install" }, t("home.install.cta"));
    installSlot.replaceChildren(
      h(
        "section",
        { class: "card install-card", "aria-labelledby": "install-h" },
        h("h2", { id: "install-h", class: "card__title" }, t("home.install.title")),
        h("p", null, t("home.install.body")),
        h("div", { class: "row" }, primary, h("button", { type: "button", class: "btn btn--text", onclick: () => { dismissInstall(); installSlot.replaceChildren(); h1.focus(); } }, t("home.install.dismiss"))),
      ),
    );
  };
  renderInstall();
  const offInstall = onInstallChange(renderInstall);

  // ---- this week ----
  const task = weekTask(shortlist);
  const href = task === "save" || task === "wait" ? "#/funding" : "#/me";
  const guideSlot = h("p", { class: "week__guide" });
  const week = h(
    "section",
    { class: "card week", "aria-labelledby": "week-h" },
    h("h2", { id: "week-h", class: "card__title" }, t("home.week.title")),
    h("p", null, t(`home.week.${task}.body`)),
    linkButton(href, t(`home.week.${task}.cta`), true),
    guideSlot,
  );
  getGuides().then(
    (guides) => {
      const g = guides[0];
      if (g) guideSlot.replaceChildren(h("a", { href: `#/learn/${encodeURIComponent(g.slug)}`, "data-focus-key": "week-guide" }, t("home.week.guide", { title: g.title })));
    },
    () => {},
  );

  const load = () => {
    matchesBlock.replaceChildren(h("ul", { class: "card-list", "aria-label": t("home.matches.title"), "aria-busy": "true" }, skeletonCards(3)));
    getListings().then(
      (listings) => {
        if (!profile) return;
        const results = sortForHome(match(profile, listings, today), today).slice(0, 3);
        if (results.length === 0) {
          matchesBlock.replaceChildren(
            emptyState({
              title: t("home.empty.title"),
              body: t("home.empty.body"),
              action: linkButton("#/me", t("home.empty.cta"), true),
              extra: h("a", { class: "btn btn--text", href: "#/learn" }, t("nav.learn")),
            }),
          );
        } else {
          matchesBlock.replaceChildren(
            h("ul", { class: "card-list", "aria-label": t("home.matches.title") }, results.map((m) => matchCard(m, today))),
            h("p", null, h("a", { class: "btn btn--text", href: "#/funding" }, t("home.matches.seeAll"))),
            h("p", { class: "explainer" }, t("fit.explainer")),
          );
        }
        ctx.restore();
      },
      () => {
        matchesBlock.replaceChildren(errorState({ title: t("matches.error.title"), body: t("matches.error.body"), onRetry: load }));
        ctx.restore();
      },
    );
  };

  main.replaceChildren(
    h("div", { class: "view view--fade" }, banner(), h1, installSlot, h("section", { "aria-labelledby": "matches-h" }, h("h2", { id: "matches-h", class: "section-title" }, t("home.matches.title")), matchesBlock), week, pageFooter()),
  );
  ctx.setTitle(t("title.home"));
  ctx.ready(h1);
  load();
  return { destroy: offInstall };
};
