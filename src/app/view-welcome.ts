// The front door for a first visit (no profile yet): the FANM wordmark, one line, a short blurb and one button.
// Matches the website hero (cocoa background, Bodoni wordmark). No pricing here: see docs/v3-welcome-and-pricing-plan.md §3.
import type { View } from "./ctx.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";

export const viewWelcome: View = (main, ctx) => {
  const h1 = h(
    "h1",
    { class: "welcome__brand", tabindex: "-1" },
    h("span", { class: "welcome__fanm" }, "FANM"),
    " ", // so screen readers say "FANM The Collective"
    h("span", { class: "welcome__the" }, t("welcome.collective")),
  );
  main.replaceChildren(
    h(
      "div",
      { class: "welcome" },
      h1,
      h("span", { class: "welcome__rule", "aria-hidden": "true" }),
      h("p", { class: "welcome__headline" }, t("welcome.headline"), " ", h("em", null, t("welcome.headline.accent"))),
      h("p", { class: "welcome__blurb" }, t("welcome.blurb")),
      h("a", { class: "btn welcome__cta", href: "#/onboarding", "data-testid": "welcome-start" }, t("welcome.cta"), icon("chevron-right")),
      h("p", { class: "welcome__note" }, t("welcome.note")),
      h("p", { class: "welcome__browse" }, t("welcome.browse.lead"), " ", h("a", { href: "#/learn", "data-testid": "welcome-browse" }, t("welcome.browse.link"))),
    ),
  );
  ctx.setTitle(t("title.welcome"));
  ctx.ready(h1);
};
