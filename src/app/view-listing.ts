// Listing detail: facts first, the official link, save to shortlist, then the assistant.
import { isoDateLocal, match } from "../shared/matcher.ts";
import type { Listing, MatchResult, ShortlistStage } from "../shared/types.ts";
import { mountAssistant } from "./assistant.ts";
import { announce } from "./chrome.ts";
import { banner, deadlineLines, errorState, fitBadge, isHttps, pageFooter, renameHeading, skeletonLines, stageIcon } from "./components.ts";
import type { View } from "./ctx.ts";
import { getListings } from "./data.ts";
import { h, icon, nextId } from "./dom.ts";
import { t } from "./i18n.ts";
import { formatDate, isClosed } from "./logic.ts";
import { backLabelKey } from "./router.ts";
import { STAGES, addItem, findItem, insertAt, removeItem, setStage } from "./shortlist.ts";

export const viewListing: View = (main, ctx) => {
  const route = ctx.route;
  const id = route.name === "listing" ? route.id : "";
  const today = isoDateLocal(new Date());
  const profile = ctx.store.readProfile();
  let assistant: { destroy(): void } | null = null;

  const backKey = backLabelKey(ctx.prev, "nav.back.funding");
  const backHash = backKey === "nav.back.home" ? "#/home" : backKey === "nav.back.me" ? "#/me" : backKey === "nav.back.learn" ? "#/learn" : backKey === "nav.back.programs" ? "#/funding/all" : "#/funding";
  const back = h("a", { class: "back-link", href: backHash, onclick: (e: Event) => { e.preventDefault(); ctx.goBack(backHash); } }, icon("chevron-left"), t(backKey));
  const h1 = h("h1", { class: "page-title", tabindex: "-1" }, t("state.loading"));
  const body = h("div", { "aria-busy": "true" }, skeletonLines(5));

  main.replaceChildren(h("div", { class: "view view--push" }, back, banner(), h1, body, pageFooter()));
  ctx.setTitle(t("state.loading"));
  ctx.ready(h1);

  const renderListing = (listing: Listing) => {
    const result: MatchResult | undefined = profile ? match(profile, [listing], today)[0] : undefined;
    renameHeading(h1, listing.name);
    ctx.setTitle(t("title.listing", { name: listing.name }));
    const out: Node[] = [h("p", { class: "funder" }, listing.provider)];
    if (listing.summary) out.push(h("p", null, listing.summary));
    if (result) out.push(h("p", null, fitBadge(result.fit)));

    if (listing.sample) out.push(h("div", { class: "notice notice--sample" }, icon("info"), h("p", null, t("listing.sample"))));
    out.push(h("div", { class: "notice" }, icon("info"), h("p", null, `${t("listing.unverified")} ${t("listing.unverified.next")}`), h("p", null, t("listing.neverPay"))));
    if (isClosed(listing.deadline, today)) out.push(h("div", { class: "notice" }, icon("clock"), h("p", null, t("listing.closed"))));

    if (!profile) {
      out.push(h("div", { class: "card state" }, h("p", null, t("listing.noProfile.body")), h("a", { class: "btn btn--primary", href: "#/onboarding" }, t("listing.noProfile.cta"))));
    } else if (result && result.reasons.length > 0) {
      out.push(h("section", { "aria-labelledby": "why-h" }, h("h2", { id: "why-h", class: "section-title" }, t("listing.why.title")), h("ul", { class: "reasons" }, result.reasons.map((r) => h("li", null, r)))));
    }

    // ---- the facts ----
    const unknown = t("listing.fact.unknown");
    const joinList = (xs: string[]) => xs.join(", ");
    const counties = joinList(listing.counties.map((c) => t(`onboarding.county.option.${c}`)));
    const districts = listing.districts && listing.districts.length > 0 ? ` (${joinList(listing.districts.map((n) => t("onboarding.district.option", { n })))})` : "";
    const facts: [string, Node | string][] = [
      [t("listing.fact.type"), t(`listing.kind.${listing.kind}`)],
      [t("listing.fact.amount"), listing.amount?.text || unknown],
      [t("listing.fact.deadline"), h("span", { class: "deadline-lines" }, deadlineLines(listing.deadline, today))],
      [t("listing.fact.counties"), counties + districts],
      [t("listing.fact.stage"), joinList(listing.stages.map((s) => t(`onboarding.stage.${s}.label`)))],
      [t("listing.fact.forProfit"), t(listing.forProfitOnly ? "listing.fact.forProfit.forProfitOnly" : "listing.fact.forProfit.both")],
      [t("listing.fact.fee"), listing.applicationFee === 0 ? t("listing.fee.none") : unknown],
      [t("listing.fact.lastChecked"), listing.lastCheckedAt ? formatDate(listing.lastCheckedAt, today) : unknown],
    ];
    out.push(
      h("section", { "aria-labelledby": "facts-h" }, h("h2", { id: "facts-h", class: "section-title" }, t("listing.facts.title")), h("dl", { class: "facts" }, facts.map(([k, v]) => h("div", { class: "facts__row" }, h("dt", null, k), h("dd", null, v))))),
    );

    if (!listing.sample && isHttps(listing.sourceUrl)) {
      out.push(h("p", null, h("a", { class: "btn btn--primary btn--block", href: listing.sourceUrl, target: "_blank", rel: "noopener noreferrer", "aria-label": t("listing.source.label", { name: listing.name }), "data-focus-key": "source" }, t("listing.source.cta"), icon("external"))));
    }

    // ---- shortlist block ----
    const shortlistBlock = h("div", { class: "shortlist-block" });
    const renderShortlist = (focusStage = false) => {
      const item = findItem(ctx.store.readShortlist(), listing.id);
      if (!item) {
        shortlistBlock.replaceChildren(h("button", { type: "button", class: "btn btn--primary btn--block", "data-testid": "listing-save", onclick: save }, icon("bookmark"), t("listing.save.cta")));
        return;
      }
      const selId = nextId("stage");
      const pill = h("span", { class: `stage-pill stage-pill--${item.stage}` }, stageIcon(item.stage));
      const select = h("select", { id: selId, class: "stage-select", "data-testid": "listing-stage" }, STAGES.map((s) => h("option", { value: s, selected: s === item.stage }, t(`stage.${s}`))));
      select.addEventListener("change", () => {
        const stage = select.value as ShortlistStage;
        ctx.store.writeShortlist(setStage(ctx.store.readShortlist(), listing.id, stage, new Date().toISOString()));
        pill.className = `stage-pill stage-pill--${stage}`;
        pill.firstElementChild?.replaceWith(stageIcon(stage)); // swap only the icon, so the focused select is not re-parented
        announce(t("listing.stage.changed", { stage: t(`stage.${stage}`) }));
      });
      pill.append(select, icon("chevron-down"));
      shortlistBlock.replaceChildren(
        h("label", { for: selId, class: "label" }, t("listing.stage.label")),
        pill,
        h("button", { type: "button", class: "btn btn--text", onclick: remove }, t("listing.save.remove")),
      );
      if (focusStage) select.focus();
    };
    const undoRow = h("div", { class: "undo-row", role: "status" });
    const save = () => {
      undoRow.replaceChildren();
      ctx.store.writeShortlist(addItem(ctx.store.readShortlist(), listing.id, new Date().toISOString()));
      renderShortlist(true); // the pressed button is gone, so focus goes to the stage select
      announce(t("listing.save.done"));
    };
    const remove = () => {
      const list = ctx.store.readShortlist();
      const r = removeItem(list, listing.id);
      if (!r) return;
      ctx.store.writeShortlist(r.list);
      renderShortlist();
      shortlistBlock.querySelector<HTMLElement>("button")?.focus();
      // Undo is an in-flow status row next to the Save button, so it is the next Tab stop. It is its own announcement.
      undoRow.replaceChildren(
        h("span", null, t("listing.removed")),
        h("button", { type: "button", class: "btn btn--text", onclick: () => {
          ctx.store.writeShortlist(insertAt(ctx.store.readShortlist(), r.item, r.index));
          undoRow.replaceChildren();
          renderShortlist(true);
          announce(t("me.shortlist.restored", { name: listing.name }));
        } }, t("me.shortlist.undo")),
      );
    };
    renderShortlist();
    out.push(shortlistBlock, undoRow);

    const assistantRoot = h("section", { class: "assistant", "data-testid": "assistant" });
    out.push(assistantRoot);
    body.replaceChildren(...out);
    body.setAttribute("aria-busy", "false");
    assistant = mountAssistant(assistantRoot, { listing, profile, deviceId: () => ctx.store.getDeviceId() });
    ctx.restore();
  };

  const load = () => {
    body.replaceChildren(skeletonLines(5));
    getListings().then(
      (all) => {
        const listing = all.find((l) => l.id === id);
        if (!listing) {
          renameHeading(h1, t("listing.notFound.title"));
          ctx.setTitle(t("listing.notFound.title"));
          body.replaceChildren(h("p", null, t("listing.notFound.body")), h("a", { class: "btn btn--primary", href: "#/funding" }, t("listing.notFound.cta")));
          body.setAttribute("aria-busy", "false");
          return;
        }
        renderListing(listing);
      },
      () => {
        renameHeading(h1, t("matches.error.title"));
        ctx.setTitle(t("matches.error.title"));
        body.setAttribute("aria-busy", "false");
        body.replaceChildren(errorState({ title: t("matches.error.title"), body: t("matches.error.body"), onRetry: load }));
      },
    );
  };
  load();
  return { destroy: () => assistant?.destroy() };
};
