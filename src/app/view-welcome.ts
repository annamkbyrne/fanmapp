// The front door for a first visit (no profile yet). Like the onboarding slides in many store apps:
// swipe through four slides (Welcome, How it works, What you get, the Fanm Path) while the dots,
// "Get funded" and the note stay put at the bottom. Words come from the website (fanmco.netlify.app),
// adapted to the app's guardrails. Swiping is native CSS scroll snap; the dots are buttons, so it also
// works with a keyboard, a switch or a screen reader. See docs/v3-welcome-and-pricing-plan.md.
// When accounts are on, "Get funded" opens "Create your account": Google sign-in is required to enter (ADR 0003).
import { openSignIn, signInRequired, takeAuthReturn } from "./auth.ts";
import { announce } from "./chrome.ts";
import type { View } from "./ctx.ts";
import { openInstallHelp } from "./install-help.ts";
import { isStandalone } from "../pwa/install.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";

const ROMAN = ["I", "II", "III", "IV", "V", "VI"] as const;
/** Steps per Fanm Path stage (stage IV has four, as on the website). */
export const PATH_STEPS = [3, 3, 3, 4, 3] as const;
/** Stage III (Loan-ready) opens first, as on the website. */
const START_STAGE = 2;

function slideHead(prefix: string): HTMLElement[] {
  return [
    h("p", { class: "welcome__kicker" }, t(`${prefix}.kicker`)),
    h("h2", { class: "welcome__title" }, t(`${prefix}.title`), " ", h("em", null, t(`${prefix}.title.accent`))),
  ];
}

function slideIntro(h1: HTMLElement): HTMLElement[] {
  return [
    h1,
    h("span", { class: "welcome__rule", "aria-hidden": "true" }),
    h("p", { class: "welcome__headline" }, t("welcome.headline"), " ", h("em", null, t("welcome.headline.accent"))),
    h("p", { class: "welcome__blurb" }, t("welcome.blurb")),
  ];
}

function slideHow(): HTMLElement[] {
  return [
    ...slideHead("welcome.how"),
    h(
      "ol",
      { class: "how" },
      ...[1, 2, 3].map((n) =>
        h(
          "li",
          { class: "how__step" },
          h("span", { class: "how__num", "aria-hidden": "true" }, `0${n}`),
          h(
            "div",
            { class: "how__text" },
            h("h3", { class: "how__title" }, t(`welcome.how.s${n}.title`), " ", h("em", null, t(`welcome.how.s${n}.accent`))),
            h("p", null, t(`welcome.how.s${n}.body`)),
            h("p", { class: "how__meta" }, t(`welcome.how.s${n}.meta`)),
          ),
        ),
      ),
    ),
  ];
}

function slideGet(): HTMLElement[] {
  return [
    ...slideHead("welcome.get"),
    h(
      "ul",
      { class: "get" },
      ...ROMAN.map((num, i) =>
        h(
          "li",
          { class: `get__tile get__tile--${i + 1}` },
          h("span", { class: "get__num", "aria-hidden": "true" }, num),
          h("span", { class: "get__name" }, t(`welcome.get.i${i + 1}.name`)),
          h("span", { class: "get__title" }, t(`welcome.get.i${i + 1}.title`)),
        ),
      ),
    ),
  ];
}

function slidePath(): HTMLElement[] {
  const num = h("p", { class: "path__of" });
  const title = h("h3", { class: "path__title" });
  const body = h("p", { class: "path__body" });
  const steps = h("ol", { class: "path__steps" });
  const panel = h("div", { class: "path__panel", "aria-live": "polite", "data-testid": "path-panel" }, num, title, body, steps);
  const buttons: HTMLButtonElement[] = [];
  const pick = (i: number) => {
    const n = i + 1;
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    num.textContent = t("welcome.path.of", { stage: ROMAN[i] ?? "" });
    title.replaceChildren(h("em", null, t(`welcome.path.${n}.title`)));
    body.textContent = t(`welcome.path.${n}.body`);
    steps.replaceChildren(
      ...Array.from({ length: PATH_STEPS[i] ?? 3 }, (_, s) =>
        h("li", null, h("span", { class: "path__step-num", "aria-hidden": "true" }, `0${s + 1}`), h("span", null, t(`welcome.path.${n}.s${s + 1}`))),
      ),
    );
  };
  PATH_STEPS.forEach((_, i) => {
    const b = h(
      "button",
      { type: "button", class: "path__stage", "aria-pressed": "false", "data-testid": `path-stage-${i + 1}`, onclick: () => pick(i) },
      h("span", { class: "path__stage-num", "aria-hidden": "true" }, ROMAN[i] ?? ""),
      h("span", { class: "path__stage-name" }, t(`welcome.path.${i + 1}.name`)),
    ) as HTMLButtonElement;
    buttons.push(b);
  });
  pick(START_STAGE);
  return [
    ...slideHead("welcome.path"),
    h("p", { class: "welcome__tap" }, t("welcome.path.tap"), " →"),
    h("div", { class: "path__stages", role: "group", "aria-label": t("welcome.path.stages") }, ...buttons),
    panel,
  ];
}

export const viewWelcome: View = (main, ctx) => {
  const h1 = h(
    "h1",
    { class: "welcome__brand", tabindex: "-1" },
    h("span", { class: "welcome__fanm" }, "FANM"),
    " ", // so screen readers say "FANM The Collective"
    h("span", { class: "welcome__the" }, t("welcome.collective")),
  );
  const contents = [slideIntro(h1), slideHow(), slideGet(), slidePath()];
  const total = contents.length;
  const slides = contents.map((kids, i) =>
    h(
      "div",
      { class: `welcome__slide welcome__slide--${i + 1}`, role: "group", "aria-roledescription": "slide", "aria-label": t("welcome.slide", { n: i + 1, total }), "data-testid": "welcome-slide" },
      h("div", { class: "welcome__slide-inner" }, ...kids),
    ),
  );
  const track = h("div", { class: "welcome__track", tabindex: "0", "aria-label": t("welcome.carousel"), "aria-roledescription": "carousel", role: "region", "data-testid": "welcome-track" }, ...slides);

  const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const dots = Array.from({ length: total }, (_, i) =>
    h(
      "button",
      { type: "button", class: "welcome__dot", "aria-label": t("welcome.dot", { n: i + 1, total }), "data-testid": `welcome-dot-${i + 1}`,
        onclick: () => track.scrollTo({ left: i * track.clientWidth, behavior: reduced() ? "auto" : "smooth" }) },
      h("span", { "aria-hidden": "true" }),
    ),
  );
  let current = -1;
  const mark = () => {
    const i = Math.max(0, Math.min(total - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))));
    if (i === current) return;
    current = i;
    dots.forEach((d, j) => (j === i ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")));
    slides.forEach((s, j) => s.toggleAttribute("data-current", j === i));
  };
  track.addEventListener("scroll", mark, { passive: true });
  mark();

  const cta = h("a", { class: "btn welcome__cta", href: "#/onboarding", "data-testid": "welcome-start" }, t("welcome.cta"), icon("chevron-right"));
  cta.addEventListener("click", (e) => {
    if (!signInRequired()) return; // signed in, or accounts not set up on this deploy: straight to onboarding
    e.preventDefault();
    openSignIn({ opener: cta, next: "onboarding", onSkip: () => cta.focus() });
  });
  // "Get the app": install steps before she signs in. Hidden inside the installed app.
  const getApp = isStandalone()
    ? null
    : h("button", { type: "button", class: "welcome__getapp", "data-testid": "welcome-get-app" }, t("welcome.install.link"));
  getApp?.addEventListener("click", () => openInstallHelp(getApp));
  // Back from Google without signing in (she cancelled, or it failed): say so kindly.
  const back = takeAuthReturn();
  const failNote = h("p", { class: "welcome__note welcome__note--alert", role: "status", "data-testid": "welcome-auth-failed" });
  if (back?.outcome === "failed" || (back?.outcome === "ok" && signInRequired())) {
    failNote.textContent = t("auth.failed.welcome");
    announce(t("auth.failed.welcome"));
  } else failNote.hidden = true;

  main.replaceChildren(
    h(
      "div",
      { class: "welcome" },
      track,
      h(
        "div",
        { class: "welcome__footer" },
        h("div", { class: "welcome__dots", role: "group", "aria-label": t("welcome.dots") }, ...dots),
        cta,
        getApp,
        h("p", { class: "welcome__note" }, t("welcome.note")),
        failNote,
      ),
    ),
  );
  ctx.setTitle(t("title.welcome"));
  ctx.ready(h1);
};
