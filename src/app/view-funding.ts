// Funding: every match, closest deadline first, with a filter sheet.
import { match, isoDateLocal } from "../shared/matcher.ts";
import type { MatchResult } from "../shared/types.ts";
import { announce } from "./chrome.ts";
import { banner, choiceRow, emptyState, errorState, linkButton, matchCard, pageFooter, pageHeading, skeletonCards } from "./components.ts";
import type { View } from "./ctx.ts";
import { getListings } from "./data.ts";
import { h } from "./dom.ts";
import { t } from "./i18n.ts";
import { NO_FILTERS, activeFilterCount, availableKinds, filterMatches, sortByDeadline } from "./logic.ts";
import type { Filters, Kind } from "./logic.ts";
import { openSheet } from "./sheet.ts";
import { fundingSwitch } from "./view-programs.ts";

// Filters live in memory for the session. main.ts resets them when she leaves Funding and listing pages.
let filters: Filters = { ...NO_FILTERS, kinds: [] };
export function resetFundingFilters(): void {
  filters = { ...NO_FILTERS, kinds: [] };
}

export const viewFunding: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  const profile = ctx.store.readProfile();
  let all: MatchResult[] | null = null;

  const h1 = pageHeading(t("funding.title"));
  const count = h("p", { class: "count", role: "status" }, t("state.loading"));
  const filterBtn = h("button", { type: "button", class: "btn btn--secondary", "data-testid": "filter-open" });
  const clearBtn = h("button", { type: "button", class: "btn btn--text" }, t("funding.filter.reset"));
  const toolbar = h("div", { class: "toolbar" }, filterBtn, clearBtn);
  const results = h("div");
  toolbar.hidden = true;

  const labelButtons = () => {
    const n = activeFilterCount(filters);
    filterBtn.textContent = n > 0 ? t("funding.filter.openWithCount", { count: n }) : t("funding.filter.open");
    clearBtn.hidden = n === 0;
  };

  const renderList = (justApplied = false) => {
    if (!all) return;
    labelButtons();
    const shown = filterMatches(all, filters, today);
    count.textContent = t("funding.count", { count: shown.length });
    if (all.length === 0) {
      toolbar.hidden = true;
      results.replaceChildren(emptyState({ title: t("funding.empty.title"), body: t("funding.empty.body"), action: linkButton("#/me", t("funding.empty.cta"), true), extra: h("a", { class: "btn btn--text", href: "#/learn" }, t("nav.learn")) }));
      return;
    }
    toolbar.hidden = false;
    if (shown.length === 0) {
      const reset = h("button", { type: "button", class: "btn btn--primary", onclick: () => { filters = { ...NO_FILTERS, kinds: [] }; renderList(); } }, t("funding.filter.reset"));
      results.replaceChildren(emptyState({ title: t("funding.emptyFiltered.title"), body: t("funding.emptyFiltered.body"), action: reset }));
      return;
    }
    results.replaceChildren(h("ul", { class: "card-list", "aria-label": t("funding.title") }, shown.map((m) => matchCard(m, today, 2)))  );
  };

  const openFilters = () => {
    if (!all) return;
    const kinds = availableKinds(all);
    let draft: Filters = { fit: filters.fit, kinds: [...filters.kinds], closing: filters.closing };
    const initial = JSON.stringify(draft);
    openSheet({
      title: t("funding.filter.title"),
      confirmLabel: t("common.done"),
      opener: filterBtn,
      build(body) {
        const fitGroup = h("fieldset", { class: "segmented" }, h("legend", { class: "legend" }, t("funding.filter.fit.legend")));
        for (const [v, label] of [["all", t("funding.filter.fit.all")], ["eligible", t("fit.eligible")], ["check", t("fit.check")]] as const) {
          fitGroup.append(choiceRow({ type: "radio", name: "fit", value: v, label, checked: draft.fit === v, onChange: () => { draft.fit = v; } }));
        }
        const typeGroup = h("fieldset", { class: "choices" }, h("legend", { class: "legend" }, t("funding.filter.type.legend")));
        for (const k of kinds) {
          typeGroup.append(choiceRow({ type: "checkbox", name: "kind", value: k, label: t(`listing.kind.${k}`), checked: draft.kinds.includes(k), onChange: (i) => {
            const set = new Set<Kind>(draft.kinds);
            if (i.checked) set.add(k);
            else set.delete(k);
            draft.kinds = [...set];
          } }));
        }
        const closing = choiceRow({ type: "checkbox", name: "closing", value: "closing", label: t("funding.filter.closing"), checked: draft.closing, onChange: (i) => { draft.closing = i.checked; } });
        const reset = h("button", { type: "button", class: "btn btn--text", onclick: () => {
          draft = { ...NO_FILTERS, kinds: [] };
          body.querySelectorAll<HTMLInputElement>("input").forEach((i) => { i.checked = i.name === "fit" && i.value === "all"; });
        } }, t("funding.filter.reset"));
        body.append(fitGroup, typeGroup, h("div", { class: "choices" }, closing), reset);
        return {
          isDirty: () => JSON.stringify(draft) !== initial,
          submit: () => {
            filters = draft;
            renderList(true);
            announce(count.textContent ?? "");
            return true;
          },
        };
      },
    });
  };
  filterBtn.addEventListener("click", openFilters);
  clearBtn.addEventListener("click", () => { filters = { ...NO_FILTERS, kinds: [] }; renderList(); filterBtn.focus(); });

  const load = () => {
    results.replaceChildren(h("ul", { class: "card-list", "aria-busy": "true", "aria-label": t("funding.title") }, skeletonCards(4)));
    count.textContent = t("state.loading");
    getListings().then(
      (listings) => {
        all = profile ? sortByDeadline(match(profile, listings, today), today) : [];
        renderList();
        ctx.restore();
      },
      () => {
        toolbar.hidden = true;
        count.textContent = "";
        results.replaceChildren(errorState({ title: t("matches.error.title"), body: t("matches.error.body"), onRetry: load }));
        ctx.restore();
      },
    );
  };

  main.replaceChildren(
    h("div", { class: "view view--fade" }, banner(), fundingSwitch("funding"), h1, toolbar, count, h("p", { class: "hint" }, t("funding.sort.note")), h("p", { class: "hint" }, t("fit.explainer")), results, pageFooter()),
  );
  labelButtons();
  ctx.setTitle(t("title.funding"));
  ctx.ready(h1);
  load();
};
