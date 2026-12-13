// Onboarding: county, (district), stage and for-profit, needs. Answers stay in memory across steps.
// Step changes use history.pushState on the same hash so the system Back button goes to the previous step.
import type { County, Need, Profile, Stage } from "../shared/types.ts";
import { announce } from "./chrome.ts";
import { choiceRow, fieldError, hideError } from "./components.ts";
import type { View } from "./ctx.ts";
import { DISTRICT_LOOKUP_URL } from "./config.ts";
import { h, icon, nextId } from "./dom.ts";
import { t } from "./i18n.ts";


type StepId = "county" | "district" | "stage" | "needs";
type Answers = {
  county?: County;
  district?: number | "unsure";
  stage?: Stage;
  forProfit: boolean;
  needs: Set<Need>;
};

const COUNTIES: County[] = ["miami-dade", "broward", "palm-beach"];
const STAGES: Stage[] = ["idea", "started", "growing"];
const NEEDS: Need[] = ["money", "people", "skills"];

export function stepsFor(county: County | undefined): StepId[] {
  return county === "miami-dade" ? ["county", "district", "stage", "needs"] : ["county", "stage", "needs"];
}

export function buildProfile(a: Answers): Profile | null {
  if (!a.county || !a.stage) return null;
  const profile: Profile = { county: a.county, stage: a.stage, forProfit: a.forProfit, needs: NEEDS.filter((n) => a.needs.has(n)) };
  if (a.county === "miami-dade" && typeof a.district === "number") profile.district = a.district;
  return profile;
}

export const viewOnboarding: View = (main, ctx) => {
  const answers: Answers = { forProfit: true, needs: new Set() };
  let index = 0; // zero-based position in the step list
  let maxIndex = 0;
  let storageFailed = false;
  history.replaceState({ fanmStep: 0 }, "");

  const onPop = (e: PopStateEvent) => {
    const s = (e.state as { fanmStep?: number } | null)?.fanmStep ?? 0;
    index = Math.max(0, Math.min(s, maxIndex, stepsFor(answers.county).length - 1));
    render();
  };
  window.addEventListener("popstate", onPop);

  const forward = () => {
    index += 1;
    maxIndex = Math.max(maxIndex, index);
    history.pushState({ fanmStep: index }, "");
    render();
  };

  function fail(group: HTMLElement, errorEl: HTMLElement, message: string, focusEl: HTMLElement | null) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    group.querySelectorAll("input,select").forEach((i) => i.setAttribute("aria-invalid", "true"));
    announce(message);
    focusEl?.focus();
  }

  function render() {
    const steps = stepsFor(answers.county);
    const step = steps[index] ?? "county";
    const total = steps.length;
    const h1 = h("h1", { class: "page-title", id: "ob-title", tabindex: "-1" }, titleFor(step));
    const progressText = t("onboarding.progress", { current: index + 1, total });
    const errorId = nextId("ob-err");
    const hintId = nextId("ob-hint");
    const errorEl = fieldError(errorId);
    const view = h("div", { class: "view view--fade" });

    const top = h("div", { class: "onboarding__top" });
    if (index > 0) {
      top.append(
        h("button", { type: "button", class: "back-link", onclick: () => history.back() }, icon("chevron-left"), t("common.back")),
      );
    } else {
      top.append(h("a", { class: "back-link", href: "#/welcome" }, icon("chevron-left"), t("common.back")));
    }
    view.append(
      top,
      h("div", { class: "progress" }, h("progress", { max: total, value: index + 1, "aria-label": progressText }), h("span", { class: "progress__text" }, progressText)),
      h1,
    );

    let primary: HTMLElement;
    const privacy = h("p", { class: "privacy-line" }, icon("lock"), t("privacy.savedOnPhone"));
    const extras: Node[] = [];

    if (step === "county") {
      view.append(h("p", { id: hintId, class: "hint" }, t("onboarding.county.hint")));
      const group = h("fieldset", { class: "choices", "aria-labelledby": "ob-title", "aria-describedby": `${hintId} ${errorId}` });
      for (const c of COUNTIES) {
        group.append(
          choiceRow({
            type: "radio",
            name: "county",
            value: c,
            label: t(`onboarding.county.option.${c}`),
            checked: answers.county === c,
            onChange: () => {
              const was = answers.county;
              answers.county = c;
              if (was === "miami-dade" && c !== "miami-dade") delete answers.district; // her district no longer applies
              hideError(errorEl);
              group.querySelectorAll("input").forEach((i) => i.removeAttribute("aria-invalid"));
            },
          }),
        );
      }
      view.append(group, errorEl);
      primary = h("button", { type: "button", class: "btn btn--primary btn--block", "data-testid": "onboarding-continue", onclick: () => {
        if (!answers.county) return fail(group, errorEl, t("onboarding.county.error"), group.querySelector("input"));
        forward();
      } }, t("onboarding.next"));
      // "Not in South Florida?" disclosure. Focus stays on the button.
      const bodyId = nextId("ob-outside");
      const body = h("div", { id: bodyId, class: "disclosure__body" }, h("p", null, t("onboarding.outside.body")), h("a", { class: "btn btn--secondary", href: "#/learn" }, t("onboarding.outside.guides")));
      body.hidden = true;
      const toggle = h("button", { type: "button", class: "btn btn--text", "aria-expanded": "false", "aria-controls": bodyId }, t("onboarding.outside.link"));
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        body.hidden = !open;
      });
      extras.push(toggle, body);
    } else if (step === "district") {
      view.append(h("p", { id: hintId, class: "hint" }, t("onboarding.district.hint")));
      const selectId = nextId("ob-district");
      const select = h("select", { id: selectId, class: "select", "aria-describedby": `${hintId} ${errorId}` },
        h("option", { value: "" }, t("onboarding.district.placeholder")),
        h("option", { value: "unsure", selected: answers.district === "unsure" }, t("onboarding.district.notSure")),
        Array.from({ length: 13 }, (_, i) => h("option", { value: String(i + 1), selected: answers.district === i + 1 }, t("onboarding.district.option", { n: i + 1 }))),
      );
      select.addEventListener("change", () => {
        hideError(errorEl);
        select.removeAttribute("aria-invalid");
        answers.district = select.value === "unsure" ? "unsure" : select.value ? Number(select.value) : undefined;
      });
      const wrap = h("div", { class: "field" }, h("label", { for: selectId }, t("onboarding.district.label")), select, errorEl);
      view.append(
        wrap,
        h("a", { class: "btn btn--text", href: DISTRICT_LOOKUP_URL, target: "_blank", rel: "noopener noreferrer", "aria-label": `${t("onboarding.district.lookup")} ${t("common.opensNewTab")}` }, t("onboarding.district.lookup"), icon("external")),
      );
      primary = h("button", { type: "button", class: "btn btn--primary btn--block", "data-testid": "onboarding-continue", onclick: () => {
        if (typeof answers.district !== "number" && answers.district !== "unsure") return fail(wrap, errorEl, t("onboarding.district.error"), select);
        forward();
      } }, t("onboarding.next"));
      extras.push(h("button", { type: "button", class: "btn btn--text", onclick: () => { answers.district = "unsure"; forward(); } }, t("onboarding.district.notSure")));
    } else if (step === "stage") {
      const stageGroup = h("fieldset", { class: "choices", "aria-describedby": errorId }, h("legend", { class: "legend" }, t("onboarding.stage.legend")));
      for (const s of STAGES) {
        stageGroup.append(choiceRow({ type: "radio", name: "stage", value: s, label: t(`onboarding.stage.${s}.label`), hint: t(`onboarding.stage.${s}.hint`), checked: answers.stage === s, onChange: () => {
          answers.stage = s;
          hideError(errorEl);
          stageGroup.querySelectorAll("input").forEach((i) => i.removeAttribute("aria-invalid"));
        } }));
      }
      const note = h("p", { class: "note", role: "status" });
      const showNote = () => {
        note.textContent = answers.forProfit ? "" : t("onboarding.forProfit.no.note");
      };
      const profitGroup = h("fieldset", { class: "choices" }, h("legend", { class: "legend" }, t("onboarding.forProfit.legend")));
      for (const [v, key] of [[true, "onboarding.forProfit.yes"], [false, "onboarding.forProfit.no"]] as const) {
        profitGroup.append(choiceRow({ type: "radio", name: "forProfit", value: String(v), label: t(key), checked: answers.forProfit === v, onChange: () => {
          answers.forProfit = v;
          showNote();
        } }));
      }
      showNote();
      view.append(stageGroup, errorEl, profitGroup, note);
      primary = h("button", { type: "button", class: "btn btn--primary btn--block", "data-testid": "onboarding-continue", onclick: () => {
        if (!answers.stage) return fail(stageGroup, errorEl, t("onboarding.stage.error"), stageGroup.querySelector("input"));
        forward();
      } }, t("onboarding.next"));
    } else {
      view.append(h("p", { id: hintId, class: "hint" }, t("onboarding.needs.hint")));
      const group = h("fieldset", { class: "choices", "aria-labelledby": "ob-title", "aria-describedby": hintId });
      for (const n of NEEDS) {
        group.append(choiceRow({ type: "checkbox", name: "needs", value: n, label: t(`onboarding.needs.${n}.label`), hint: t(`onboarding.needs.${n}.hint`), checked: answers.needs.has(n), onChange: (input) => {
          if (input.checked) answers.needs.add(n);
          else answers.needs.delete(n);
        } }));
      }
      view.append(group, errorEl);
      const finish = () => {
        const profile = buildProfile(answers);
        if (!profile) return;
        const saved = ctx.store.writeProfile(profile);
        if (!saved && !storageFailed) {
          // Matches still work this session (the store keeps it in memory). Say so, and let her retry or go on.
          storageFailed = true;
          errorEl.textContent = t("onboarding.error.storage");
          errorEl.hidden = false;
          errorEl.setAttribute("role", "alert");
          announce(t("onboarding.error.storage"));
          return;
        }
        announce(t("onboarding.done"));
        ctx.navigate("#/plan");
      };
      primary = h("button", { type: "button", class: "btn btn--primary btn--block", "data-testid": "onboarding-finish", onclick: finish }, t("onboarding.finish"));
      if (storageFailed) extras.push(h("button", { type: "button", class: "btn btn--secondary", onclick: finish }, t("common.tryAgain")));
    }

    view.append(primary, ...extras, privacy);
    main.replaceChildren(view);
    ctx.setTitle(t("title.onboarding"));
    ctx.ready(h1);
  }

  function titleFor(step: StepId): string {
    return step === "county" ? t("onboarding.county.title") : step === "district" ? t("onboarding.district.title") : step === "stage" ? t("onboarding.stage.title") : t("onboarding.needs.title");
  }

  render();
  return { destroy: () => window.removeEventListener("popstate", onPop) };
};
