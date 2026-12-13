// Village (demo): mentors and pods. Every person and group is a labeled sample. Nothing leaves the phone.
// Screens: #/village, #/village/mentors, #/mentor/:id, #/village/pods, #/pod/:id. Plan: docs/v5-hub-plan.md.
import { isoDateLocal } from "../shared/matcher.ts";
import type { County, Stage } from "../shared/types.ts";
import { announce } from "./chrome.ts";
import { banner, choiceRow, emptyState, fieldError, pageFooter, pageHeading } from "./components.ts";
import type { Ctx, View } from "./ctx.ts";
import { h, icon, nextId } from "./dom.ts";
import { t } from "./i18n.ts";
import { backLabelKey } from "./router.ts";
import { openSheet } from "./sheet.ts";
import { longDate } from "./view-programs.ts";
import {
  COUNTIES, HELP_NEEDS, MENTORS, NO_MENTOR_FILTERS, NO_POD_FILTERS, PODS, STAGES,
  askProblem, filterMentors, filterPods, introsLeftThisMonth, nextClinic, nextMonthStart, podStatus,
} from "./village.ts";
import type { HelpNeed, Mentor, MentorFilters, Pod, PodFilters } from "./village.ts";

export const CLINIC_URL = "https://fanmco.netlify.app/#join";

let mentorFilters: MentorFilters | null = null;
let podFilters: PodFilters | null = null;
export function resetVillageFilters(): void {
  mentorFilters = null;
  podFilters = null;
}

const needLabel = (n: HelpNeed) => t(`village.need.${n}`);
const countyLabel = (c: County | "online") => (c === "online" ? t("village.where.online") : t(`onboarding.county.option.${c}`));
const stageLabel = (s: Stage) => t(`onboarding.stage.${s}.label`);

function sampleTag(): HTMLElement {
  return h("span", { class: "ptag ptag--sample" }, t("programs.tag.sample"));
}
function sampleNotice(): HTMLElement {
  return h("div", { class: "notice notice--sample", "data-testid": "village-sample-notice" }, icon("info"), h("p", null, t("village.sample.notice")));
}
/** Initials now; the lead's photos later (mentor.photo). Decorative: the name is always in text next to it. */
function avatar(initials: string, size: "sm" | "lg" = "sm", photo?: string): HTMLElement {
  if (photo) return h("img", { class: `avatar avatar--${size}`, src: photo, alt: "" });
  return h("span", { class: `avatar avatar--${size}`, "aria-hidden": "true" }, initials);
}
function select(label: string, name: string, options: [string, string][], value: string, onChange: (v: string) => void): HTMLElement {
  const id = nextId("vf");
  const el = h("select", { id, name, class: "field__select", "data-testid": `village-filter-${name}` }, options.map(([v, text]) => h("option", { value: v, selected: v === value ? "" : null }, text)));
  el.addEventListener("change", () => onChange(el.value));
  return h("div", { class: "field" }, h("label", { class: "field__label", for: id }, label), el);
}
function backLink(ctx: Ctx, fallbackHash: string, fallbackKey: string): HTMLElement {
  const key = backLabelKey(ctx.prev, fallbackKey);
  const hash = ({ "nav.back.village": "#/village", "nav.back.mentors": "#/village/mentors", "nav.back.pods": "#/village/pods", "nav.back.home": "#/home", "nav.back.me": "#/me" } as Record<string, string>)[key] ?? fallbackHash;
  return h("a", { class: "back-link", href: hash, onclick: (e: Event) => { e.preventDefault(); ctx.goBack(hash); } }, icon("chevron-left"), t(key));
}
function villageSwitch(current: "mentors" | "pods"): HTMLElement {
  const link = (name: "mentors" | "pods", href: string) =>
    h("a", { class: "switch__item", href, "data-testid": `switch-${name}`, "aria-current": current === name ? "page" : null }, t(`village.switch.${name}`));
  return h("nav", { class: "switch", "aria-label": t("village.switch.label") }, link("mentors", "#/village/mentors"), link("pods", "#/village/pods"));
}

// ---------------- Village home ----------------
export const viewVillage: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  const h1 = pageHeading(t("village.title"));
  const state = ctx.store.readVillage();

  const path = (href: string, testid: string, title: string, body: string, cta: string) =>
    h("a", { class: "card path-card", href, "data-testid": testid }, h("span", { class: "path-card__text" }, h("strong", null, title), h("span", null, body), h("span", { class: "path-card__cta" }, cta)), icon("chevron-right"));

  const clinicDate = nextClinic(today);
  const clinic = h(
    "section",
    { class: "card clinic", "aria-labelledby": "clinic-h", "data-testid": "clinic-card" },
    h("p", { class: "clinic__kicker" }, t("village.clinic.kicker")),
    h("h2", { id: "clinic-h", class: "section-title" }, t("village.clinic.title")),
    h("p", null, t("village.clinic.body")),
    h("p", { class: "clinic__next" }, t("village.clinic.next", { date: `${new Date(clinicDate + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })}, ${longDate(clinicDate)}` })),
    h("p", { class: "clinic__member", "data-testid": "clinic-member" }, t("village.clinic.member")),
    h(
      "div",
      { class: "clinic__actions" },
      h("a", { class: "btn btn--primary", href: CLINIC_URL, target: "_blank", rel: "noopener noreferrer" }, t("village.clinic.cta"), h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`), icon("external")),
      h("a", { class: "btn btn--text clinic__plans", href: "#/plan" }, t("village.clinic.plans")),
    ),
  );

  const mine: Node[] = [];
  for (const r of state.intros) {
    const m = MENTORS.find((x) => x.id === r.mentorId);
    if (m) mine.push(h("li", null, h("a", { href: `#/mentor/${m.id}` }, t("village.mine.intro", { name: m.displayName })), h("span", { class: "mine__status" }, t("village.mine.status", { date: longDate(r.at) }))));
  }
  for (const r of state.pods) {
    const p = PODS.find((x) => x.id === r.podId);
    if (p) mine.push(h("li", null, h("a", { href: `#/pod/${p.id}` }, t("village.mine.pod", { title: p.name })), h("span", { class: "mine__status" }, t("village.mine.status", { date: longDate(r.at) }))));
  }
  const mineSection = mine.length
    ? h("section", { class: "mine", "aria-labelledby": "mine-h", "data-testid": "village-mine" }, h("h2", { id: "mine-h", class: "section-title" }, t("village.mine.title")), h("ul", { class: "mine__list" }, mine))
    : null;

  main.replaceChildren(
    h(
      "div",
      { class: "view view--fade village" },
      banner(),
      h1,
      h("p", { class: "village__sub" }, t("village.subtitle")),
      sampleNotice(),
      h("p", null, t("village.intro")),
      path("#/village/mentors", "village-mentors", t("village.path.mentors.title"), t("village.path.mentors.body"), t("village.path.mentors.cta")),
      path("#/village/pods", "village-pods", t("village.path.pods.title"), t("village.path.pods.body"), t("village.path.pods.cta")),
      mineSection,
      clinic,
      h("p", { class: "village__rules" }, t("village.rules.line")),
      pageFooter(),
    ),
  );
  ctx.setTitle(t("village.title"));
  ctx.ready(h1);
  ctx.restore();
};

// ---------------- Mentors ----------------
function mentorCard(m: Mentor): HTMLElement {
  const nameId = nextId("mentor");
  return h(
    "li",
    { class: "card mentor-card", "data-testid": "mentor-card" },
    h(
      "a",
      { class: "mentor-card__link", href: `#/mentor/${encodeURIComponent(m.id)}`, "data-focus-key": `mentor:${m.id}`, "aria-labelledby": nameId },
      avatar(m.initials, "sm", m.photo),
      h(
        "span",
        { class: "mentor-card__text" },
        h("span", { class: "mentor-card__top" }, h("strong", { id: nameId, class: "mentor-card__name" }, m.displayName), sampleTag()),
        h("span", { class: "mentor-card__biz" }, t("village.mentor.biz", { title: m.businessType, n: m.yearsInBusiness, name: countyLabel(m.county) })),
        h("span", { class: "ptags" }, m.needs.map((n) => h("span", { class: "ptag ptag--plain" }, needLabel(n)))),
        h("span", { class: "mentor-card__note" }, `“${m.note}”`),
        h("span", { class: m.takingNew ? "mentor-card__avail" : "mentor-card__avail is-full" }, m.availability),
      ),
      icon("chevron-right"),
    ),
  );
}

export const viewMentors: View = (main, ctx) => {
  const profile = ctx.store.readProfile();
  mentorFilters ??= { ...NO_MENTOR_FILTERS, county: profile?.county ?? "all" };
  const h1 = pageHeading(t("village.mentors.title"));
  const count = h("p", { class: "count", role: "status" });
  const results = h("div");
  const filterBar = h("div", { class: "programs__filters" });
  const clear = h("button", { type: "button", class: "btn btn--text", onclick: () => { mentorFilters = { ...NO_MENTOR_FILTERS }; renderFilters(); render(); } }, t("funding.filter.reset"));

  const render = () => {
    const f = mentorFilters!;
    const shown = filterMentors(MENTORS, f);
    count.textContent = t("village.mentors.count", { count: shown.length });
    clear.hidden = JSON.stringify(f) === JSON.stringify(NO_MENTOR_FILTERS);
    results.replaceChildren(
      shown.length
        ? h("ul", { class: "card-list", "aria-label": t("village.mentors.title") }, shown.map(mentorCard))
        : emptyState({ title: t("village.mentors.empty.title"), body: t("village.mentors.empty.body") }),
    );
  };
  const update = (patch: Partial<MentorFilters>) => {
    mentorFilters = { ...mentorFilters!, ...patch };
    render();
    announce(count.textContent ?? "");
  };
  const renderFilters = () => {
    const f = mentorFilters!;
    filterBar.replaceChildren(
      select(t("village.filter.need"), "need", [["all", t("village.filter.need.all")], ...HELP_NEEDS.map((n): [string, string] => [n, needLabel(n)])], f.need, (v) => update({ need: v as MentorFilters["need"] })),
      select(t("programs.filter.county"), "county", [["all", t("programs.filter.county.all")], ...COUNTIES.map((c): [string, string] => [c, countyLabel(c)])], f.county, (v) => update({ county: v as MentorFilters["county"] })),
      select(t("programs.filter.stage"), "stage", [["all", t("programs.filter.stage.all")], ...STAGES.map((s): [string, string] => [s, stageLabel(s)])], f.stage, (v) => update({ stage: v as MentorFilters["stage"] })),
      select(t("village.filter.available"), "available", [["all", t("village.filter.available.all")], ["open", t("village.filter.available.open")]], f.available ? "open" : "all", (v) => update({ available: v === "open" })),
    );
  };
  renderFilters();
  render();

  main.replaceChildren(
    h("div", { class: "view view--fade village" }, banner(), backLink(ctx, "#/village", "nav.back.village"), villageSwitch("mentors"), h1, sampleNotice(), h("p", null, t("village.mentors.intro")), filterBar, h("div", { class: "toolbar" }, count, clear), results, pageFooter()),
  );
  ctx.setTitle(t("village.mentors.title"));
  ctx.ready(h1);
  ctx.restore();
};

function openIntroSheet(ctx: Ctx, m: Mentor, opener: HTMLElement, done: () => void): void {
  const profile = ctx.store.readProfile();
  openSheet({
    title: t("village.ask.title", { name: m.displayName }),
    confirmLabel: t("village.ask.send"),
    opener,
    build(body) {
      let need: HelpNeed = m.needs[0] ?? "money";
      const needSel = select(t("village.ask.need"), "ask-need", m.needs.map((n): [string, string] => [n, needLabel(n)]), need, (v) => { need = v as HelpNeed; });
      const askId = nextId("ask");
      const hintId = `${askId}-hint`;
      const errId = `${askId}-err`;
      const ask = h("textarea", { id: askId, class: "textarea", rows: "3", maxlength: "280", "aria-describedby": `${hintId} ${errId}`, "data-testid": "ask-input" });
      const err = fieldError(errId);
      const noPitch = choiceRow({ type: "checkbox", name: "no-pitch", value: "yes", label: t("village.ask.noPitch") });
      const shares = profile
        ? t("village.ask.shares", { name: countyLabel(profile.county), stage: stageLabel(profile.stage) })
        : t("village.ask.shares.none");
      body.append(
        needSel,
        h("div", { class: "field" }, h("label", { class: "field__label", for: askId }, t("village.ask.label")), h("p", { id: hintId, class: "hint" }, t("village.ask.hint")), ask, err),
        h("p", { class: "hint" }, shares),
        noPitch,
        h("p", { class: "hint" }, t("village.ask.demo")),
      );
      return {
        isDirty: () => ask.value.trim() !== "",
        submit: () => {
          const problem = askProblem(ask.value) ?? (noPitch.querySelector("input")!.checked ? null : "village.ask.error.noPitch");
          if (problem) {
            err.textContent = t(problem);
            err.hidden = false;
            if (problem === "village.ask.error.noPitch") noPitch.querySelector("input")!.focus();
            else { ask.setAttribute("aria-invalid", "true"); ask.focus(); }
            return false;
          }
          const state = ctx.store.readVillage();
          state.intros.push({ mentorId: m.id, need, at: isoDateLocal(new Date()) });
          ctx.store.writeVillage(state);
          announce(t("village.ask.sent"));
          done();
          return true;
        },
      };
    },
  });
}

export const viewMentor: View = (main, ctx) => {
  const id = ctx.route.name === "mentor" ? ctx.route.id : "";
  const m = MENTORS.find((x) => x.id === id);
  const back = backLink(ctx, "#/village/mentors", "nav.back.mentors");
  if (!m) {
    const h1 = pageHeading(t("village.notFound.title"));
    main.replaceChildren(h("div", { class: "view view--push" }, back, h1, emptyState({ title: t("village.notFound.title"), body: t("village.notFound.body"), action: h("a", { class: "btn btn--primary", href: "#/village/mentors" }, t("village.path.mentors.cta")) })));
    ctx.setTitle(t("village.notFound.title"));
    ctx.ready(h1);
    return;
  }
  const h1 = pageHeading(m.displayName);
  const action = h("div", { class: "mentor__action" });
  const status = h("p", { class: "mentor__status", role: "status" });

  const renderAction = () => {
    const today = isoDateLocal(new Date());
    const state = ctx.store.readVillage();
    const mine = state.intros.find((i) => i.mentorId === m.id);
    if (mine) {
      const cancel = h("button", { type: "button", class: "btn btn--text", onclick: () => {
        const s = ctx.store.readVillage();
        s.intros = s.intros.filter((i) => i.mentorId !== m.id);
        ctx.store.writeVillage(s);
        announce(t("village.ask.cancelled"));
        renderAction();
      } }, t("village.ask.cancel"));
      action.replaceChildren(h("p", { class: "notice notice--sample" }, icon("check-circle"), h("span", null, t("village.ask.already", { date: longDate(mine.at) }))), cancel);
      return;
    }
    if (!m.takingNew) {
      action.replaceChildren(h("p", { class: "hint" }, t("village.ask.full", { name: m.displayName, title: m.availability })), h("a", { class: "btn btn--secondary", href: "#/village/mentors" }, t("village.ask.others")));
      return;
    }
    if (introsLeftThisMonth(state, today) === 0) {
      action.replaceChildren(h("p", { class: "hint", "data-testid": "intro-limit" }, t("village.ask.limit", { date: longDate(nextMonthStart(today)) })), h("a", { class: "btn btn--secondary", href: "#/plan" }, t("village.ask.seePlans")));
      return;
    }
    const btn = h("button", { type: "button", class: "btn btn--primary btn--block", "data-testid": "ask-intro" }, t("village.ask.cta"));
    btn.addEventListener("click", () => openIntroSheet(ctx, m, btn, () => { status.textContent = t("village.ask.sent"); renderAction(); }));
    action.replaceChildren(btn, h("p", { class: "hint" }, t("village.ask.freeNote")));
  };
  renderAction();

  const facts: [string, string][] = [
    [t("village.fact.business"), m.businessType],
    [t("village.fact.years"), t("village.fact.years.value", { n: m.yearsInBusiness })],
    [t("village.fact.county"), countyLabel(m.county)],
    [t("village.fact.stages"), m.stages.map(stageLabel).join(", ")],
    [t("village.fact.reply"), t("village.fact.reply.value", { days: m.responseDays })],
  ];
  const safety = (key: string) => h("button", { type: "button", class: "btn btn--text", onclick: () => { status.textContent = t("village.safety.demo"); } }, t(key));

  main.replaceChildren(
    h(
      "div",
      { class: "view view--push village mentor" },
      back,
      banner(),
      h("div", { class: "mentor__head" }, avatar(m.initials, "lg", m.photo), h("div", null, h1, h("p", { class: "mentor__tags" }, sampleTag(), " ", h("span", { class: m.takingNew ? "mentor-card__avail" : "mentor-card__avail is-full" }, m.availability)))),
      h("p", { class: "hint" }, t("village.photo.later")),
      sampleNotice(),
      h("p", { class: "mentor__note" }, `“${m.note}”`),
      h("section", { "aria-labelledby": "help-h" }, h("h2", { id: "help-h", class: "section-title" }, t("village.profile.helps")), h("p", { class: "ptags" }, m.needs.map((n) => h("span", { class: "ptag ptag--plain" }, needLabel(n))))),
      h("section", { "aria-labelledby": "offers-h" }, h("h2", { id: "offers-h", class: "section-title" }, t("village.profile.offers")), h("ul", { class: "mentor__offers" }, m.offers.map((o) => h("li", null, o)))),
      h("section", { "aria-labelledby": "about-h" }, h("h2", { id: "about-h", class: "section-title" }, t("village.profile.about")), h("p", null, m.about)),
      h("dl", { class: "facts" }, facts.map(([k, v]) => h("div", { class: "facts__row" }, h("dt", null, k), h("dd", null, v)))),
      h("p", { class: "village__rules" }, t("village.profile.rules")),
      action,
      status,
      h("div", { class: "mentor__safety" }, safety("village.safety.report"), safety("village.safety.block")),
      pageFooter(),
    ),
  );
  ctx.setTitle(m.displayName);
  ctx.ready(h1);
  ctx.restore();
};

// ---------------- Pods ----------------
function podFacts(p: Pod, today: string): HTMLElement {
  const st = podStatus(p, today);
  return h(
    "span",
    { class: "ptags" },
    h("span", { class: "ptag ptag--plain" }, needLabel(p.need)),
    h("span", { class: "ptag ptag--plain" }, stageLabel(p.stage)),
    h("span", { class: "ptag ptag--plain" }, countyLabel(p.where)),
    h("span", { class: `ptag ptag--plain pod-status pod-status--${st}` }, st === "full" ? t("village.pod.full") : t("village.pod.seats", { count: p.seatsOpen, total: p.seatsTotal })),
  );
}
function podCard(p: Pod, today: string): HTMLElement {
  const nameId = nextId("pod");
  return h(
    "li",
    { class: "card mentor-card", "data-testid": "pod-card" },
    h(
      "a",
      { class: "mentor-card__link", href: `#/pod/${encodeURIComponent(p.id)}`, "data-focus-key": `pod:${p.id}`, "aria-labelledby": nameId },
      avatar(p.hostInitials, "sm"),
      h(
        "span",
        { class: "mentor-card__text" },
        h("span", { class: "mentor-card__top" }, h("strong", { id: nameId, class: "mentor-card__name" }, p.name), sampleTag()),
        h("span", { class: "mentor-card__biz" }, t("village.pod.rhythm"), " · ", t("village.pod.starts", { date: longDate(p.startDate) })),
        podFacts(p, today),
        h("span", { class: "mentor-card__note" }, t("village.pod.host", { name: p.hostName })),
      ),
      icon("chevron-right"),
    ),
  );
}

export const viewPods: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  const profile = ctx.store.readProfile();
  podFilters ??= { ...NO_POD_FILTERS, where: profile?.county ?? "all" };
  const h1 = pageHeading(t("village.pods.title"));
  const count = h("p", { class: "count", role: "status" });
  const results = h("div");
  const filterBar = h("div", { class: "programs__filters" });
  const clear = h("button", { type: "button", class: "btn btn--text", onclick: () => { podFilters = { ...NO_POD_FILTERS }; renderFilters(); render(); } }, t("funding.filter.reset"));

  const render = () => {
    const f = podFilters!;
    const shown = filterPods(PODS, f, today);
    count.textContent = t("village.pods.count", { count: shown.length });
    clear.hidden = JSON.stringify(f) === JSON.stringify(NO_POD_FILTERS);
    results.replaceChildren(
      shown.length
        ? h("ul", { class: "card-list", "aria-label": t("village.pods.title") }, shown.map((p) => podCard(p, today)))
        : emptyState({ title: t("village.pods.empty.title"), body: t("village.pods.empty.body") }),
    );
  };
  const update = (patch: Partial<PodFilters>) => {
    podFilters = { ...podFilters!, ...patch };
    render();
    announce(count.textContent ?? "");
  };
  const renderFilters = () => {
    const f = podFilters!;
    filterBar.replaceChildren(
      select(t("village.filter.need"), "need", [["all", t("village.filter.need.all")], ...HELP_NEEDS.map((n): [string, string] => [n, needLabel(n)])], f.need, (v) => update({ need: v as PodFilters["need"] })),
      select(t("village.filter.where"), "where", [["all", t("village.filter.where.all")], ...COUNTIES.map((c): [string, string] => [c, countyLabel(c)]), ["online", countyLabel("online")]], f.where, (v) => update({ where: v as PodFilters["where"] })),
      select(t("programs.filter.stage"), "stage", [["all", t("programs.filter.stage.all")], ...STAGES.map((s): [string, string] => [s, stageLabel(s)])], f.stage, (v) => update({ stage: v as PodFilters["stage"] })),
      select(t("village.filter.seats"), "seats", [["all", t("village.filter.seats.all")], ["open", t("village.filter.seats.open")]], f.openOnly ? "open" : "all", (v) => update({ openOnly: v === "open" })),
    );
  };
  renderFilters();
  render();

  main.replaceChildren(
    h("div", { class: "view view--fade village" }, banner(), backLink(ctx, "#/village", "nav.back.village"), villageSwitch("pods"), h1, sampleNotice(), h("p", null, t("village.pods.intro")), filterBar, h("div", { class: "toolbar" }, count, clear), results, pageFooter()),
  );
  ctx.setTitle(t("village.pods.title"));
  ctx.ready(h1);
  ctx.restore();
};

export const viewPod: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  const id = ctx.route.name === "pod" ? ctx.route.id : "";
  const p = PODS.find((x) => x.id === id);
  const back = backLink(ctx, "#/village/pods", "nav.back.pods");
  if (!p) {
    const h1 = pageHeading(t("village.notFound.title"));
    main.replaceChildren(h("div", { class: "view view--push" }, back, h1, emptyState({ title: t("village.notFound.title"), body: t("village.notFound.body"), action: h("a", { class: "btn btn--primary", href: "#/village/pods" }, t("village.path.pods.cta")) })));
    ctx.setTitle(t("village.notFound.title"));
    ctx.ready(h1);
    return;
  }
  const h1 = pageHeading(p.name);
  const action = h("div", { class: "mentor__action" });
  const status = h("p", { class: "mentor__status", role: "status" });

  const renderAction = () => {
    const state = ctx.store.readVillage();
    const mine = state.pods.find((r) => r.podId === p.id);
    const other = state.pods.find((r) => r.podId !== p.id);
    if (mine) {
      const leave = h("button", { type: "button", class: "btn btn--text", onclick: () => {
        const s = ctx.store.readVillage();
        s.pods = s.pods.filter((r) => r.podId !== p.id);
        ctx.store.writeVillage(s);
        announce(t("village.join.cancelled"));
        renderAction();
      } }, t("village.join.cancel"));
      action.replaceChildren(h("p", { class: "notice notice--sample" }, icon("check-circle"), h("span", null, t("village.join.already", { date: longDate(mine.at) }))), leave);
      return;
    }
    if (podStatus(p, today) === "full") {
      action.replaceChildren(h("p", { class: "hint" }, t("village.join.full")), h("a", { class: "btn btn--secondary", href: "#/village/pods" }, t("village.join.others")));
      return;
    }
    if (other) {
      const op = PODS.find((x) => x.id === other.podId);
      action.replaceChildren(h("p", { class: "hint", "data-testid": "pod-one-at-a-time" }, t("village.join.oneAtATime", { title: op?.name ?? "" })));
      return;
    }
    const btn = h("button", { type: "button", class: "btn btn--primary btn--block", "data-testid": "join-pod" }, t("village.join.cta"));
    btn.addEventListener("click", () => {
      openSheet({
        title: t("village.join.title", { title: p.name }),
        confirmLabel: t("village.join.send"),
        opener: btn,
        build(body) {
          const whyId = nextId("why");
          const errId = `${whyId}-err`;
          const why = h("textarea", { id: whyId, class: "textarea", rows: "2", maxlength: "200", "aria-describedby": errId, "data-testid": "join-why" });
          const err = fieldError(errId);
          const rules = choiceRow({ type: "checkbox", name: "rules", value: "yes", label: t("village.join.agree") });
          body.append(
            h("div", { class: "field" }, h("label", { class: "field__label", for: whyId }, t("village.join.why")), why, err),
            h("ul", { class: "pod__rules" }, ["village.rules.1", "village.rules.2", "village.rules.3", "village.rules.4"].map((k) => h("li", null, t(k)))),
            rules,
            h("p", { class: "hint" }, t("village.join.member")),
          );
          return {
            isDirty: () => why.value.trim() !== "",
            submit: () => {
              const problem = why.value.trim().length < 5 ? "village.join.error.why" : rules.querySelector("input")!.checked ? null : "village.join.error.rules";
              if (problem) {
                err.textContent = t(problem);
                err.hidden = false;
                (problem === "village.join.error.why" ? why : rules.querySelector("input")!).focus();
                return false;
              }
              const s = ctx.store.readVillage();
              s.pods.push({ podId: p.id, at: isoDateLocal(new Date()) });
              ctx.store.writeVillage(s);
              announce(t("village.join.sent"));
              status.textContent = t("village.join.sent");
              renderAction();
              return true;
            },
          };
        },
      });
    });
    action.replaceChildren(btn, h("p", { class: "hint" }, t("village.join.member")));
  };
  renderAction();

  main.replaceChildren(
    h(
      "div",
      { class: "view view--push village" },
      back,
      banner(),
      h1,
      h("p", { class: "mentor__tags" }, sampleTag()),
      sampleNotice(),
      podFacts(p, today),
      h("p", null, t("village.pod.rhythm.long"), " ", t("village.pod.starts", { date: longDate(p.startDate) })),
      h("p", { class: "mentor-card__host" }, avatar(p.hostInitials, "sm"), h("span", null, t("village.pod.host", { name: p.hostName }))),
      h("section", { "aria-labelledby": "aims-h" }, h("h2", { id: "aims-h", class: "section-title" }, t("village.pod.aims")), h("ul", null, p.aims.map((a) => h("li", null, a)))),
      h("section", { "aria-labelledby": "rules-h" }, h("h2", { id: "rules-h", class: "section-title" }, t("village.rules.title")), h("ul", null, ["village.rules.1", "village.rules.2", "village.rules.3", "village.rules.4"].map((k) => h("li", null, t(k))))),
      action,
      status,
      h("p", { class: "village__rules" }, t("village.pod.circle")),
      pageFooter(),
    ),
  );
  ctx.setTitle(p.name);
  ctx.ready(h1);
  ctx.restore();
};
