// "Here's your plan": one suggested plan from her answers, right after onboarding (and from Me).
// Everyone can start free. Paid buttons open the website's no-payment reservation form until Stripe exists.
import { announce } from "./chrome.ts";
import type { View } from "./ctx.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";
import { COMPARE_IDS, recommendPlan, RESERVE_URL, type PlanId } from "./plans.ts";
import { scoreAnswers } from "./scorecard.ts";

function benefits(id: string): HTMLElement {
  return h("ul", { class: "plan-card__list" }, ...[1, 2, 3].map((n) => h("li", null, icon("check"), t(`plan.${id}.b${n}`))));
}

export const viewPlan: View = (main, ctx) => {
  // After onboarding it is part of the first-run flow; opened from inside the app it has a Back link instead.
  const inApp = ctx.prev !== null && ctx.prev.name !== "onboarding";
  const backHash = ctx.prev?.name === "scorecard" ? "#/scorecard" : "#/me";
  const backKey = ctx.prev?.name === "scorecard" ? "nav.back.scorecard" : "nav.back.me";
  const saved = ctx.store.readScorecard();
  const plan: PlanId = recommendPlan(ctx.store.readProfile(), saved ? scoreAnswers(saved.answers) : null);
  const paid = plan !== "free";
  const done = () => (inApp ? ctx.goBack(backHash) : ctx.navigate("#/home"));

  const h1 = h("h1", { class: "page-title", tabindex: "-1" }, t("plan.title"));
  const status = h("p", { class: "plan__status", role: "status" });
  const card = h(
    "section",
    { class: `card plan-card plan-card--${plan}`, "aria-labelledby": "plan-name", "data-testid": "plan-card", "data-plan": plan },
    h("p", { class: "kicker" }, t("plan.suggested")),
    h("h2", { id: "plan-name", class: "plan-card__name" }, t(`plan.${plan}.name`)),
    h("p", { class: "plan-card__price" }, t(`plan.${plan}.price`), h("span", { class: "plan-card__sub" }, t(`plan.${plan}.sub`))),
    benefits(plan),
    plan === "founding" ? h("p", { class: "plan-card__condition" }, t("plan.founding.condition")) : null,
  );

  const reserve = h(
    "a",
    { class: "btn btn--primary", href: RESERVE_URL, target: "_blank", rel: "noopener noreferrer", "data-testid": "plan-reserve",
      onclick: () => { status.textContent = t("plan.reserve.opened"); announce(t("plan.reserve.opened")); } },
    t("plan.reserve"), h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`), icon("external"),
  );
  const free = h("button", { type: "button", class: paid ? "btn btn--secondary" : "btn btn--primary", "data-testid": "plan-free", onclick: done }, t(inApp ? "plan.keepFree" : "plan.startFree"));

  const compare = h(
    "details",
    { class: "plan-compare" },
    h("summary", null, t("plan.compare")),
    h(
      "ul",
      { class: "plan-compare__list" },
      ...COMPARE_IDS.map((id) =>
        h("li", { class: "plan-compare__item" },
          h("p", { class: "plan-compare__name" }, h("strong", null, t(`plan.${id}.name`)), " ", h("span", null, t(`plan.${id}.price`))),
          h("p", { class: "plan-compare__sub" }, t(`plan.${id}.sub`)),
          benefits(id),
          id === "founding" ? h("p", { class: "plan-compare__sub" }, t("plan.founding.condition")) : null,
        ),
      ),
    ),
  );

  main.replaceChildren(
    h(
      "div",
      { class: "view view--fade plan" },
      inApp ? h("a", { class: "back-link", href: backHash, onclick: (e: Event) => { e.preventDefault(); ctx.goBack(backHash); } }, icon("chevron-left"), t(backKey)) : null,
      h("p", { class: "kicker" }, t("plan.kicker")),
      h1,
      h("p", { class: "explainer" }, t(inApp ? "plan.intro.me" : "plan.intro")),
      card,
      h("div", { class: "plan__actions" }, paid ? reserve : null, free),
      status,
      h("p", { class: "hint" }, t(paid ? "plan.note.paid" : "plan.note.free")),
      compare,
      h("p", { class: "hint plan__honest" }, t("plan.honest")),
    ),
  );
  ctx.setTitle(t("title.plan"));
  ctx.ready(h1);
};
