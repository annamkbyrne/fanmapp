// All programs: the full directory of open funding and free help, with plain tags (type, cost, amount,
// reach, last checked). Works without a profile. "For you" (#/funding) keeps the personal matches.
import { isoDateLocal } from "../shared/matcher.ts";
import type { Listing } from "../shared/types.ts";
import { announce } from "./chrome.ts";
import { banner, deadlineLines, emptyState, errorState, isHttps, pageFooter, pageHeading, skeletonCards } from "./components.ts";
import type { View } from "./ctx.ts";
import { getListings } from "./data.ts";
import { h, icon, nextId } from "./dom.ts";
import { t } from "./i18n.ts";
import { KIND_ORDER, isClosed } from "./logic.ts";

export const FTC_SCAM_URL = "https://consumer.ftc.gov/articles/government-grant-scams";

type County = Listing["counties"][number];
type Stage = Listing["stages"][number];
export type ProgramFilters = { stage: Stage | "all"; county: County | "all"; kind: Listing["kind"] | "all" };
const NONE: ProgramFilters = { stage: "all", county: "all", kind: "all" };

// Filters live in memory for the session. main.ts resets them when she leaves this page and its listings.
let filters: ProgramFilters = { ...NONE };
export function resetProgramFilters(): void {
  filters = { ...NONE };
}

/** The "For you | All programs" switch shown at the top of both Funding screens. Links, so each view has its own URL. */
export function fundingSwitch(current: "funding" | "programs"): HTMLElement {
  const link = (name: "funding" | "programs", href: string, key: string) =>
    h("a", { class: "switch__item", href, "data-testid": `switch-${name}`, "aria-current": current === name ? "page" : null }, t(key));
  return h("nav", { class: "switch", "aria-label": t("funding.switch.label") }, link("funding", "#/funding", "funding.switch.forYou"), link("programs", "#/funding/all", "funding.switch.all"));
}

/** Open listings that pass the filters: real before sample, grants first, then by name. Pure, for tests. */
export function filterPrograms(listings: readonly Listing[], f: ProgramFilters, today: string): Listing[] {
  return listings
    .filter((l) => !isClosed(l.deadline, today))
    .filter((l) => f.stage === "all" || l.stages.includes(f.stage))
    .filter((l) => f.county === "all" || l.counties.includes(f.county))
    .filter((l) => f.kind === "all" || l.kind === f.kind)
    .sort((a, b) => Number(a.sample === true) - Number(b.sample === true) || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.name.localeCompare(b.name));
}

/** "December 11, 2026". */
export function longDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function select(label: string, name: string, options: [string, string][], value: string, onChange: (v: string) => void): HTMLElement {
  const id = nextId("pf");
  const el = h("select", { id, name, class: "field__select", "data-testid": `programs-filter-${name}` }, options.map(([v, text]) => h("option", { value: v, selected: v === value ? "" : null }, text)));
  el.addEventListener("change", () => onChange(el.value));
  return h("div", { class: "field" }, h("label", { class: "field__label", for: id }, label), el);
}

export function programCard(l: Listing, today: string): HTMLElement {
  const nameId = nextId("prog");
  const tags = h("div", { class: "ptags" }, h("span", { class: `ptag ptag--${l.kind}` }, t(`programs.tag.${l.kind}`)));
  if (l.sample) tags.append(h("span", { class: "ptag ptag--sample" }, t("programs.tag.sample")));

  const facts = h(
    "dl",
    { class: "pfacts" },
    h("div", null, h("dt", null, t("programs.cost")), h("dd", { class: "pfacts__cost" }, l.costText ?? t("programs.cost.unknown"))),
    h("div", null, h("dt", null, t("programs.amount")), h("dd", { class: l.amount.text.length <= 32 ? "pfacts__amount" : "pfacts__amount pfacts__amount--long" }, l.amount.text)),
  );

  const body: Node[] = [tags, h("p", { class: "pcard__runby" }, t("programs.runBy", { name: l.provider })), h("h2", { id: nameId, class: "pcard__name" }, l.name), facts];

  if (l.providerWords) {
    const quoteId = nextId("pq");
    const quote = h("p", { id: quoteId, class: "pcard__quote is-clamped" }, h("strong", null, t("programs.words")), " ", `“${l.providerWords}”`);
    const more = h("button", { type: "button", class: "btn btn--text pcard__more", "aria-expanded": "false", "aria-controls": quoteId }, t("programs.words.more"));
    more.addEventListener("click", () => {
      const open = quote.classList.toggle("is-clamped") === false;
      more.setAttribute("aria-expanded", String(open));
      more.textContent = t(open ? "programs.words.less" : "programs.words.more");
    });
    body.push(quote, more);
  } else {
    body.push(h("p", { class: "pcard__quote" }, l.summary));
  }

  if (!l.sample) body.push(h("p", { class: "pcard__fee" }, t("programs.fee")));
  const meta = h("div", { class: "ptags" }, h("span", { class: "ptag ptag--plain" }, ...deadlineLines(l.deadline, today)));
  if (l.reach && l.reach !== "local") meta.append(h("span", { class: "ptag ptag--plain" }, t(`programs.reach.${l.reach}`)));
  body.push(meta);
  body.push(h("p", { class: "pcard__checked" }, t("programs.checked", { date: longDate(l.lastCheckedAt) })));

  const actions = h("div", { class: "pcard__actions" });
  if (l.sample) {
    actions.append(h("p", { class: "pcard__sample" }, icon("info"), t("programs.sample.note")));
  } else if (isHttps(l.sourceUrl)) {
    actions.append(
      h("a", { class: "btn btn--secondary pcard__site", href: l.sourceUrl, target: "_blank", rel: "noopener noreferrer", "data-testid": "program-site" }, t("programs.site", { name: l.provider }), h("span", { class: "pcard__newtab" }, t("programs.site.newTab"))),
    );
  }
  actions.append(h("a", { class: "btn btn--text", href: `#/listing/${encodeURIComponent(l.id)}`, "data-focus-key": `prog:${l.id}`, "aria-describedby": nameId }, t("programs.details")));
  body.push(actions);

  return h("li", { class: "card pcard", "data-testid": "program-card", "data-kind": l.kind, "aria-labelledby": nameId }, ...body);
}

export const viewPrograms: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  let all: Listing[] | null = null;

  const h1 = pageHeading(t("programs.title"));
  const sampleTag = h("p", { class: "programs__sample" }, h("span", { class: "ptag ptag--sample" }, t("programs.tag.sample")), " ", t("programs.title.sample"));
  const stats = h("p", { class: "programs__stats" });
  const filterBar = h("div", { class: "programs__filters", hidden: "" });
  const count = h("p", { class: "count", role: "status" }, t("state.loading"));
  const results = h("div");

  const renderList = () => {
    if (!all) return;
    const shown = filterPrograms(all, filters, today);
    count.textContent = t("programs.count", { count: shown.length });
    if (shown.length === 0) {
      const reset = h("button", { type: "button", class: "btn btn--primary", onclick: () => { filters = { ...NONE }; renderFilters(); renderList(); } }, t("funding.filter.reset"));
      results.replaceChildren(emptyState({ title: t("funding.emptyFiltered.title"), body: t("funding.emptyFiltered.body"), action: reset }));
      return;
    }
    results.replaceChildren(h("ul", { class: "card-list pcard-list", "aria-label": t("programs.list.label") }, shown.map((l) => programCard(l, today))));
  };

  const update = (patch: Partial<ProgramFilters>) => {
    filters = { ...filters, ...patch };
    renderList();
    announce(count.textContent ?? "");
  };

  const renderFilters = () => {
    if (!all) return;
    const kinds = KIND_ORDER.filter((k) => all!.some((l) => l.kind === k));
    filterBar.replaceChildren(
      select(t("programs.filter.stage"), "stage", [["all", t("programs.filter.stage.all")], ...(["idea", "started", "growing"] as const).map((s): [string, string] => [s, t(`onboarding.stage.${s}.label`)])], filters.stage, (v) => update({ stage: v as ProgramFilters["stage"] })),
      select(t("programs.filter.county"), "county", [["all", t("programs.filter.county.all")], ...(["miami-dade", "broward", "palm-beach"] as const).map((c): [string, string] => [c, t(`onboarding.county.option.${c}`)])], filters.county, (v) => update({ county: v as ProgramFilters["county"] })),
      select(t("programs.filter.type"), "type", [["all", t("programs.filter.type.all")], ...kinds.map((k): [string, string] => [k, t(`programs.tag.${k}`)])], filters.kind, (v) => update({ kind: v as ProgramFilters["kind"] })),
    );
    filterBar.hidden = false;
  };

  const load = () => {
    results.replaceChildren(h("ul", { class: "card-list", "aria-busy": "true", "aria-label": t("programs.list.label") }, skeletonCards(3)));
    count.textContent = t("state.loading");
    getListings().then(
      (listings) => {
        all = listings;
        const open = listings.filter((l) => !isClosed(l.deadline, today));
        const latest = open.map((l) => l.lastCheckedAt).sort().at(-1);
        stats.textContent = latest ? t("programs.stats", { count: open.length, date: longDate(latest) }) : "";
        renderFilters();
        renderList();
        ctx.restore();
      },
      () => {
        count.textContent = "";
        results.replaceChildren(errorState({ title: t("matches.error.title"), body: t("matches.error.body"), onRetry: load }));
        ctx.restore();
      },
    );
  };

  const scam = h(
    "aside",
    { class: "card programs__scam", "aria-labelledby": "scam-h" },
    h("h2", { id: "scam-h", class: "section-title" }, t("programs.scam.title")),
    h("p", null, t("programs.scam.body")),
    h("p", null, t("programs.scam.sba")),
    h("a", { href: FTC_SCAM_URL, target: "_blank", rel: "noopener noreferrer" }, t("programs.scam.link"), h("span", { class: "sr-only" }, ` ${t("programs.site.newTab")}`)),
  );
  const how = h(
    "details",
    { class: "card programs__how" },
    h("summary", null, t("programs.how.title")),
    h("ul", null, ["programs.how.1", "programs.how.2", "programs.how.3", "programs.how.4"].map((k) => h("li", null, t(k)))),
  );
  const score = h("p", { class: "programs__score" }, t("programs.score.lead"), " ", h("a", { href: "#/scorecard" }, t("programs.score.cta")));

  main.replaceChildren(
    h(
      "div",
      { class: "view view--fade programs" },
      banner(),
      fundingSwitch("programs"),
      h1,
      sampleTag,
      h("p", { class: "programs__intro" }, t("programs.intro")),
      stats,
      h("p", { class: "programs__disclaimer" }, t("programs.disclaimer")),
      filterBar,
      count,
      results,
      scam,
      how,
      score,
      pageFooter(),
    ),
  );
  ctx.setTitle(t("title.programs"));
  ctx.ready(h1);
  load();
};
