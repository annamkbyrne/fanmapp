// Home is "This week": the next step (from the Scorecard), the closest saved deadline, one task, top matches
// and an article of the week. Plus the install card after she has saved something.
import { match, isoDateLocal } from "../shared/matcher.ts";
import { currentInstallUi, dismissInstall, onInstallChange, prompt } from "../pwa/install.ts";
import { banner, emptyState, errorState, linkButton, matchCard, pageFooter, pageHeading, skeletonCards } from "./components.ts";
import type { View } from "./ctx.ts";
import { getGuides, getListings } from "./data.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";
import { closestDeadline, formatDate, sortForHome, weekIndex, weekStart, weekTask } from "./logic.ts";
import { scoreAnswers } from "./scorecard.ts";

export const viewHome: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  const profile = ctx.store.readProfile();
  const shortlist = ctx.store.readShortlist();

  const h1 = pageHeading(t("home.title"));
  const kicker = h("p", { class: "kicker" }, t("home.weekOf", { date: formatDate(weekStart(today), today) }));

  // ---- next step: the Scorecard's top fix, or an invitation to take it ----
  const sc = ctx.store.readScorecard();
  const nextStep = h("section", { class: "card next-step", "aria-labelledby": "next-h" });
  if (!sc) {
    nextStep.append(
      h("p", { class: "kicker" }, t("home.next.kicker")),
      h("h2", { id: "next-h", class: "next-step__title" }, t("home.next.take.title")),
      h("p", null, t("home.next.take.body")),
      h("a", { class: "btn btn--primary", href: "#/scorecard", "data-testid": "home-scorecard" }, t("home.next.take.cta")),
    );
  } else {
    const r = scoreAnswers(sc.answers);
    const top = r.fixes[0];
    const read = h("a", { class: "next-step__link", href: top ? `#/learn/${encodeURIComponent(top.guide)}` : "#/learn", "data-focus-key": "next-read" }, t("scorecard.result.read"));
    if (top) getGuides().then((gs) => { const g = gs.find((x) => x.slug === top.guide); if (g) read.textContent = t("scorecard.result.readTitle", { title: g.title }); }, () => {});
    nextStep.append(
      h("p", { class: "kicker" }, t("home.next.scored", { count: r.score, stage: t(`scorecard.stage.${r.stage}`) })),
      h("h2", { id: "next-h", class: "next-step__title" }, top ? t(`scorecard.q.${top.id}.fix`) : t("scorecard.result.noFixes")),
      ...(top ? [read] : []),
      h("a", { class: "btn btn--secondary", href: "#/scorecard", "data-testid": "home-scorecard" }, t("home.next.see")),
    );
  }

  // ---- closest saved deadline (only when she has one) ----
  const deadlineSlot = h("div");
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
      const g = guides.length ? guides[weekIndex(today) % guides.length] : undefined;
      if (g) guideSlot.replaceChildren(h("a", { href: `#/learn/${encodeURIComponent(g.slug)}`, "data-focus-key": "week-guide" }, t("home.week.guide", { title: g.title })));
    },
    () => {},
  );

  const load = () => {
    matchesBlock.replaceChildren(h("ul", { class: "card-list", "aria-label": t("home.matches.title"), "aria-busy": "true" }, skeletonCards(3)));
    getListings().then(
      (listings) => {
        const soon = closestDeadline(shortlist, listings, today);
        deadlineSlot.replaceChildren(
          soon
            ? h("section", { class: "card deadline-card", "aria-labelledby": "dl-h" },
                h("p", { class: "kicker" }, t("home.deadline.kicker")),
                h("h2", { id: "dl-h", class: "card__title" }, h("a", { href: `#/listing/${encodeURIComponent(soon.listing.id)}`, "data-focus-key": "deadline" }, soon.listing.name)),
                h("p", { class: "deadline-card__when" }, icon("clock"), t("home.deadline.when", { count: soon.days, date: formatDate(soon.listing.deadline, today) })))
            : "",
        );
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
    h("div", { class: "view view--fade" }, banner(), kicker, h1, nextStep, deadlineSlot, installSlot, h("section", { "aria-labelledby": "matches-h" }, h("h2", { id: "matches-h", class: "section-title" }, t("home.matches.title")), matchesBlock), week, pageFooter()),
  );
  ctx.setTitle(t("title.home"));
  ctx.ready(h1);
  load();
  return { destroy: offInstall };
};
