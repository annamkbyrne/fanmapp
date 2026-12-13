// Funding-Ready Scorecard: one question per screen, then the score, the Fanm Path stage and 3 things to fix first.
// Answers and the result stay on this phone. Business facts only.
import { isoDateLocal } from "../shared/matcher.ts";
import { announce } from "./chrome.ts";
import { banner, choiceRow, fieldError, hideError, pageFooter } from "./components.ts";
import type { View } from "./ctx.ts";
import { getGuides } from "./data.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";
import { formatDate } from "./logic.ts";
import { backLabelKey } from "./router.ts";
import { ANSWERS, QUESTIONS, scoreAnswers } from "./scorecard.ts";
import type { Answers } from "./scorecard.ts";
import { WEBSITE_URL } from "./view-learn.ts";

const STAGE_NUMBER = { idea: "I", launch: "II", loanReady: "III" } as const;

export const viewScorecard: View = (main, ctx) => {
  const saved = ctx.store.readScorecard();
  const answers: Answers = saved ? { ...saved.answers } : {};
  let index = 0;
  let showResult = saved !== null;
  let firstPaint = true;
  const backKey = backLabelKey(ctx.prev, "nav.back.home");
  const backHash = backKey === "nav.back.me" ? "#/me" : "#/home";

  const h1 = h("h1", { class: "page-title", tabindex: "-1" }, t("scorecard.title"));
  const body = h("div");
  const back = h("a", { class: "back-link", href: backHash, onclick: (e: Event) => { e.preventDefault(); ctx.goBack(backHash); } }, icon("chevron-left"), t(backKey));
  main.replaceChildren(h("div", { class: "view view--push" }, back, banner(), h1, body, pageFooter()));
  ctx.setTitle(t("scorecard.title"));

  /** Moves focus to the new step's heading (not on the first paint, where ctx.ready handles focus). */
  const focusStep = (el: HTMLElement) => {
    if (firstPaint) {
      firstPaint = false;
      ctx.ready(h1);
      return;
    }
    el.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  function renderQuestion() {
    const q = QUESTIONS[index]!;
    const total = QUESTIONS.length;
    const progressText = t("scorecard.progress", { current: index + 1, total });
    const legendId = `sc-q-${q.id}`;
    const hintId = `sc-hint-${q.id}`;
    const errorEl = fieldError(`sc-err-${q.id}`);
    const question = h("h2", { class: "section-title scorecard__question", id: legendId, tabindex: "-1" }, t(`scorecard.q.${q.id}.text`));
    const group = h("fieldset", { class: "choices", "aria-labelledby": legendId, "aria-describedby": `${hintId} sc-err-${q.id}` });
    for (const a of ANSWERS) {
      group.append(
        choiceRow({
          type: "radio", name: `sc-${q.id}`, value: a, label: t(`scorecard.q.${q.id}.${a}`), checked: answers[q.id] === a,
          onChange: () => { answers[q.id] = a; hideError(errorEl); group.querySelectorAll("input").forEach((i) => i.removeAttribute("aria-invalid")); },
        }),
      );
    }
    const next = () => {
      if (!answers[q.id]) {
        errorEl.textContent = t("scorecard.error.pick");
        errorEl.hidden = false;
        group.querySelectorAll("input").forEach((i) => i.setAttribute("aria-invalid", "true"));
        announce(t("scorecard.error.pick"));
        group.querySelector<HTMLInputElement>("input")?.focus();
        return;
      }
      if (index < total - 1) {
        index++;
        renderQuestion();
      } else {
        ctx.store.writeScorecard({ answers, takenOn: isoDateLocal(new Date()) });
        showResult = true;
        renderResult();
      }
    };
    body.replaceChildren(
      ...(index === 0 ? [h("p", { class: "explainer" }, t("scorecard.intro"))] : []),
      h("div", { class: "progress" }, h("progress", { max: total, value: index + 1, "aria-label": progressText }), h("span", { class: "progress__text" }, progressText)),
      question,
      h("p", { class: "hint", id: hintId }, t(`scorecard.q.${q.id}.hint`)),
      group,
      errorEl,
      h(
        "div", { class: "row" },
        h("button", { type: "button", class: "btn btn--primary", "data-testid": "scorecard-next", onclick: next }, index < total - 1 ? t("onboarding.next") : t("scorecard.seeScore")),
        index > 0 ? h("button", { type: "button", class: "btn btn--text", onclick: () => { index--; renderQuestion(); } }, t("common.back")) : null,
      ),
      h("p", { class: "privacy-line" }, icon("lock"), t("privacy.savedOnPhone")),
    );
    focusStep(question);
  }

  function renderResult() {
    const r = scoreAnswers(answers);
    const takenOn = ctx.store.readScorecard()?.takenOn ?? isoDateLocal(new Date());
    const scoreHeading = h("h2", { class: "scorecard__score", tabindex: "-1" },
      h("span", { class: "scorecard__number" }, String(r.score)),
      h("span", { class: "scorecard__outof" }, t("scorecard.result.outOf")),
    );
    const fixes = h("ol", { class: "fix-list" }, r.fixes.map((q) => {
      const link = h("a", { href: `#/learn/${encodeURIComponent(q.guide)}`, "data-focus-key": `fix:${q.id}` }, t("scorecard.result.read"));
      getGuides().then((gs) => {
        const g = gs.find((x) => x.slug === q.guide);
        if (g) link.textContent = t("scorecard.result.readTitle", { title: g.title });
      }, () => {});
      return h("li", { class: "fix" }, h("span", { class: "fix__text" }, t(`scorecard.q.${q.id}.fix`)), link);
    }));
    body.replaceChildren(
      h("section", { class: "scorecard-result", "aria-label": t("scorecard.result.label") },
        h("p", { class: "kicker" }, t("scorecard.result.kicker", { date: formatDate(takenOn, isoDateLocal(new Date())) })),
        scoreHeading,
        h("p", { class: "stage-tag" }, t("scorecard.result.stage", { n: STAGE_NUMBER[r.stage], stage: t(`scorecard.stage.${r.stage}`) })),
        h("p", null, t(`scorecard.stage.${r.stage}.body`)),
      ),
      r.fixes.length > 0
        ? h("section", { "aria-labelledby": "fix-h" }, h("h2", { id: "fix-h", class: "section-title" }, t("scorecard.result.fixTitle")), fixes)
        : h("p", { class: "callout" }, t("scorecard.result.noFixes")),
      h("p", { class: "explainer" }, t("scorecard.result.explainer")),
      h("div", { class: "row" },
        h("a", { class: "btn btn--primary", href: "#/funding" }, t("scorecard.result.funding")),
        h("button", { type: "button", class: "btn btn--secondary", "data-testid": "scorecard-retake", onclick: () => { index = 0; showResult = false; renderQuestion(); } }, t("scorecard.result.retake")),
      ),
      ...(ctx.store.readProfile() ? [h("p", null, h("a", { href: "#/plan", "data-testid": "scorecard-plan" }, t("scorecard.result.plan")))] : []),
      h("p", null, h("a", { href: WEBSITE_URL, target: "_blank", rel: "noopener noreferrer" }, t("scorecard.result.website"), h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`), icon("external"))),
    );
    if (!firstPaint) announce(t("scorecard.result.announce", { count: r.score }));
    focusStep(scoreHeading);
    ctx.restore();
  }

  if (showResult) renderResult();
  else renderQuestion();
};
