// Me: profile, shortlist (stage, Move up/down, Remove with Undo), install help, help, delete my data.
import { WEBSITE_URL } from "./view-learn.ts";
import { isoDateLocal } from "../shared/matcher.ts";
import type { County, Listing, Need, Profile, ShortlistItem, ShortlistStage, Stage } from "../shared/types.ts";
import { canPrompt as canPromptNow, isIOS, isIOSSafariBrowser, isStandalone, onInstallChange, prompt } from "../pwa/install.ts";
import { getAuth, signInHref, signOut, takeAuthReturn, type AuthState } from "./auth.ts";
import { announce } from "./chrome.ts";
import { banner, choiceRow, deadlineLines, errorState, hideError, pageFooter, pageHeading, skeletonCards, stageIcon } from "./components.ts";
import { SCAM_GUIDE_SLUG } from "./config.ts";
import type { View } from "./ctx.ts";
import { getListings } from "./data.ts";
import { h, icon, nextId } from "./dom.ts";
import { t } from "./i18n.ts";
import { openConfirm, openSheet } from "./sheet.ts";
import { STAGES, findItem, insertAt, moveItem, removeItem, setStage } from "./shortlist.ts";

const COUNTIES: County[] = ["miami-dade", "broward", "palm-beach"];
const BIZ_STAGES: Stage[] = ["idea", "started", "growing"];
const NEEDS: Need[] = ["money", "people", "skills"];

/** Blank is fine (optional). Otherwise a whole number from 0 to 100. */
export function parseOptionalCount(raw: string): { ok: true; value: number | undefined } | { ok: false } {
  const s = raw.trim();
  if (s === "") return { ok: true, value: undefined };
  if (!/^\d+$/.test(s)) return { ok: false };
  const n = Number(s);
  return n >= 0 && n <= 100 ? { ok: true, value: n } : { ok: false };
}

export const viewMe: View = (main, ctx) => {
  const today = isoDateLocal(new Date());
  const store = ctx.store;
  let listings: Listing[] | null = null;
  let loadFailed = false;

  const h1 = pageHeading(t("me.title"));
  const profileSection = h("section", { "aria-labelledby": "profile-h" });
  const shortlistSection = h("section", { "aria-labelledby": "shortlist-h" });
  const installSection = h("section", { "aria-labelledby": "install-h" });
  const helpHeading = h("h2", { id: "me-help", class: "section-title", tabindex: "-1" }, t("me.help.title"));
  const helpSection = h("section", { "aria-labelledby": "me-help" }, helpHeading);
  const dataSection = h("section", { "aria-labelledby": "data-h" });
  const planSection = h("section", { "aria-labelledby": "plan-h", "data-testid": "me-plan" });
  const renderPlan = () => {
    planSection.hidden = store.readProfile() === null; // the plan screen needs her answers
    planSection.replaceChildren(
      h("h2", { id: "plan-h", class: "section-title" }, t("me.plan.title")),
      h("div", { class: "card me-plan" },
        h("p", { class: "me-plan__name" }, t("plan.free.name"), " ", h("span", { class: "meta" }, t("me.plan.free"))),
        h("a", { class: "btn btn--secondary", href: "#/plan", "data-testid": "me-plan-link" }, t("me.plan.see")),
      ),
    );
  };
  // ================= account (Sign in with Google, ADR 0003) =================
  // Hidden until we know, and hidden for good when accounts aren't set up on this deploy.
  const accountSection = h("section", { "aria-labelledby": "account-h", "data-testid": "me-account", hidden: true });
  const accountStatus = h("p", { class: "sr-only", role: "status" });
  const renderAccount = (state: AuthState, note?: string) => {
    accountSection.hidden = state.status === "off";
    if (state.status === "off") return accountSection.replaceChildren();
    const head = h("h2", { id: "account-h", class: "section-title" }, t("me.account.title"));
    const noteEl = note ? h("p", { class: "hint", "data-testid": "me-account-note" }, note) : null;
    if (state.status === "in") {
      const who = state.user.email ?? state.user.name;
      const out = h("button", { type: "button", class: "btn btn--secondary", "data-testid": "me-signout" }, t("me.account.signOut"));
      out.addEventListener("click", async () => {
        out.setAttribute("aria-disabled", "true");
        const ok = await signOut();
        if (ok) {
          renderAccount({ status: "out" }, t("me.account.signedOut"));
          accountStatus.textContent = t("me.account.signedOut");
          accountSection.querySelector<HTMLElement>("[data-testid='me-signin']")?.focus();
        } else {
          out.removeAttribute("aria-disabled");
          accountStatus.textContent = t("me.account.signOutFailed");
          announce(t("me.account.signOutFailed"));
        }
      });
      accountSection.replaceChildren(head, h("div", { class: "card me-account" },
        h("p", { class: "me-account__who", "data-testid": "me-account-who" }, who ? t("me.account.signedIn", { name: who }) : t("me.account.signedInNoName")),
        noteEl, out), accountStatus);
    } else {
      accountSection.replaceChildren(head, h("div", { class: "card me-account" },
        h("p", null, t("me.account.body")),
        noteEl,
        h("a", { class: "btn btn--secondary", href: signInHref("me"), "data-testid": "me-signin" }, t("auth.google"))), accountStatus);
    }
  };
  const back = takeAuthReturn("me");
  void getAuth().then((state) => {
    if (!accountSection.isConnected) return; // she already moved on
    const note = back?.outcome === "failed" ? t("auth.failed") : back?.outcome === "ok" && state.status === "in" ? t("me.account.welcome") : undefined;
    renderAccount(state, note);
    if (note) announce(note);
  });

  const installHeading = h("h2", { id: "install-h", class: "section-title", tabindex: "-1" }, t("me.install.title"));

  // ================= profile =================
  const profileValue = (p: Profile) => {
    const unset = t("me.profile.notSet");
    const rows: [string, string][] = [
      [t("me.profile.row.county"), t(`onboarding.county.option.${p.county}`)],
    ];
    if (p.county === "miami-dade") rows.push([t("me.profile.row.district"), p.district ? t("onboarding.district.option", { n: p.district }) : unset]);
    rows.push(
      [t("me.profile.row.stage"), t(`onboarding.stage.${p.stage}.label`)],
      [t("me.profile.row.forProfit"), t(p.forProfit ? "onboarding.forProfit.yes" : "onboarding.forProfit.no")],
      [t("me.profile.row.needs"), p.needs.length ? p.needs.map((n) => t(`onboarding.needs.${n}.label`)).join(", ") : unset],
      [t("me.profile.row.years"), p.yearsInBusiness === undefined ? unset : String(p.yearsInBusiness)],
      [t("me.profile.row.employees"), p.employees === undefined ? unset : String(p.employees)],
    );
    return rows;
  };

  // Created once and re-attached on every render, so it is still in the page when the Edit sheet closes
  // and focus can return to it.
  const editBtn = h("button", { type: "button", class: "btn btn--secondary", "data-testid": "profile-edit" }, t("me.profile.edit"));
  editBtn.addEventListener("click", () => {
    const p = store.readProfile();
    if (p) openEdit(editBtn, p);
  });

  const renderProfile = () => {
    const p = store.readProfile();
    const head = h("h2", { id: "profile-h", class: "section-title" }, t("me.profile.title"));
    if (!p) {
      profileSection.replaceChildren(head, h("div", { class: "card state" }, h("p", { class: "state__title" }, t("me.profile.empty.title")), h("p", null, t("me.profile.empty.body")), h("a", { class: "btn btn--primary", href: "#/onboarding" }, t("me.profile.empty.cta"))));
      return;
    }
    profileSection.replaceChildren(head, h("dl", { class: "facts card" }, profileValue(p).map(([k, v]) => h("div", { class: "facts__row" }, h("dt", null, k), h("dd", null, v)))), editBtn);
  };

  const openEdit = (opener: HTMLElement, p: Profile) => {
    const draft = { county: p.county, district: p.district, stage: p.stage, forProfit: p.forProfit, needs: new Set<Need>(p.needs) };
    const initial = () => JSON.stringify([draft.county, draft.district ?? null, draft.stage, draft.forProfit, [...draft.needs].sort(), yearsInput.value, empInput.value]);
    const yearsInput = h("input", { type: "number", inputmode: "numeric", min: "0", max: "100", step: "1", class: "input", value: p.yearsInBusiness === undefined ? "" : String(p.yearsInBusiness) });
    const empInput = h("input", { type: "number", inputmode: "numeric", min: "0", max: "100", step: "1", class: "input", value: p.employees === undefined ? "" : String(p.employees) });
    let start = "";
    openSheet({
      title: t("me.edit.title"),
      confirmLabel: t("common.save"),
      opener,
      build(body) {
        const countyId = nextId("e-county");
        const distId = nextId("e-district");
        const county = h("select", { id: countyId, class: "select" }, COUNTIES.map((c) => h("option", { value: c, selected: c === draft.county }, t(`onboarding.county.option.${c}`))));
        const district = h("select", { id: distId, class: "select" }, h("option", { value: "" }, t("onboarding.district.notSure")), Array.from({ length: 13 }, (_, i) => h("option", { value: String(i + 1), selected: draft.district === i + 1 }, t("onboarding.district.option", { n: i + 1 }))));
        const districtField = h("div", { class: "field" }, h("label", { for: distId }, t("me.edit.district.label")), district);
        districtField.hidden = draft.county !== "miami-dade";
        county.addEventListener("change", () => {
          draft.county = county.value as County;
          districtField.hidden = draft.county !== "miami-dade";
          if (draft.county !== "miami-dade") delete draft.district;
        });
        district.addEventListener("change", () => { draft.district = district.value ? Number(district.value) : undefined; });

        const stageGroup = h("fieldset", { class: "choices" }, h("legend", { class: "legend" }, t("onboarding.stage.legend")), BIZ_STAGES.map((s) => choiceRow({ type: "radio", name: "e-stage", value: s, label: t(`onboarding.stage.${s}.label`), hint: t(`onboarding.stage.${s}.hint`), checked: draft.stage === s, onChange: () => { draft.stage = s; } })));
        const profitGroup = h("fieldset", { class: "choices" }, h("legend", { class: "legend" }, t("onboarding.forProfit.legend")), [true, false].map((v) => choiceRow({ type: "radio", name: "e-profit", value: String(v), label: t(v ? "onboarding.forProfit.yes" : "onboarding.forProfit.no"), checked: draft.forProfit === v, onChange: () => { draft.forProfit = v; } })));
        const needsGroup = h("fieldset", { class: "choices" }, h("legend", { class: "legend" }, t("onboarding.needs.title")), NEEDS.map((n) => choiceRow({ type: "checkbox", name: "e-needs", value: n, label: t(`onboarding.needs.${n}.label`), hint: t(`onboarding.needs.${n}.hint`), checked: draft.needs.has(n), onChange: (i) => { if (i.checked) draft.needs.add(n); else draft.needs.delete(n); } })));

        const numberField = (input: HTMLInputElement, label: string, hint?: string) => {
          const id = nextId("e-num");
          const errId = `${id}-err`;
          input.id = id;
          const err = h("p", { id: errId, class: "field-error" }); // empty until a real error, so nothing stale is described
          err.hidden = true;
          const describedBy = [hint ? `${id}-hint` : "", errId].filter(Boolean).join(" ");
          input.setAttribute("aria-describedby", describedBy);
          input.addEventListener("input", () => { hideError(err); input.removeAttribute("aria-invalid"); });
          return { err, node: h("div", { class: "field" }, h("label", { for: id }, label), hint ? h("p", { id: `${id}-hint`, class: "hint" }, hint) : null, input, err) };
        };
        const years = numberField(yearsInput, t("me.edit.years.label"), t("me.edit.years.hint"));
        const emps = numberField(empInput, t("me.edit.employees.label"));
        body.append(h("div", { class: "field" }, h("label", { for: countyId }, t("me.edit.county.label")), county), districtField, stageGroup, profitGroup, needsGroup, years.node, emps.node);
        start = initial();
        return {
          isDirty: () => initial() !== start,
          submit: () => {
            const y = parseOptionalCount(yearsInput.value);
            const e = parseOptionalCount(empInput.value);
            const bad: HTMLInputElement[] = [];
            if (!y.ok) { years.err.textContent = t("me.edit.error.number"); years.err.hidden = false; yearsInput.setAttribute("aria-invalid", "true"); bad.push(yearsInput); }
            if (!e.ok) { emps.err.textContent = t("me.edit.error.number"); emps.err.hidden = false; empInput.setAttribute("aria-invalid", "true"); bad.push(empInput); }
            if (bad.length || !y.ok || !e.ok) {
              announce(t("me.edit.error.number"));
              bad[0]?.focus();
              return false;
            }
            const next: Profile = { county: draft.county, stage: draft.stage, forProfit: draft.forProfit, needs: NEEDS.filter((n) => draft.needs.has(n)) };
            if (draft.county === "miami-dade" && draft.district !== undefined) next.district = draft.district;
            if (y.value !== undefined) next.yearsInBusiness = y.value;
            if (e.value !== undefined) next.employees = e.value;
            store.writeProfile(next);
            renderProfile();
            announce(t("me.edit.saved"));
            return true;
          },
        };
      },
    });
  };

  // ================= shortlist =================
  const listHost = h("div");
  const nameOf = (item: ShortlistItem): string => listings?.find((l) => l.id === item.listingId)?.name ?? item.listingId;

  // Undo lives in the page flow (a status row above the list), so it is the next Tab stop after Remove.
  const undoRow = h("div", { class: "undo-row", role: "status" });

  function renderShortlist(focus?: { id: string; what: "up" | "down" | "name" | "remove" } | "empty") {
    const items = store.readShortlist();
    const head = h("h2", { id: "shortlist-h", class: "section-title" }, t("me.shortlist.title"));
    if (items.length === 0) {
      const emptyTitle = h("p", { class: "state__title", tabindex: "-1" }, t("me.shortlist.empty.title"));
      shortlistSection.replaceChildren(head, undoRow, h("div", { class: "card state" }, emptyTitle, h("p", null, t("me.shortlist.empty.body")), h("a", { class: "btn btn--primary", href: "#/funding" }, t("me.shortlist.empty.cta"))));
      if (focus === "empty") emptyTitle.focus();
      return;
    }
    if (!listings && !loadFailed) {
      shortlistSection.replaceChildren(head, h("ul", { class: "card-list", "aria-busy": "true" }, skeletonCards(Math.min(items.length, 3))));
      return;
    }
    const ol = h("ol", { class: "card-list shortlist", "aria-label": t("me.shortlist.title") });
    items.forEach((item, i) => {
      const name = nameOf(item);
      const l = listings?.find((x) => x.id === item.listingId);
      const selId = nextId("sl-stage");
      const pill = h("span", { class: `stage-pill stage-pill--${item.stage}` }, stageIcon(item.stage));
      const select = h("select", { id: selId, class: "stage-select", "data-testid": "shortlist-stage" }, STAGES.map((s) => h("option", { value: s, selected: s === item.stage }, t(`stage.${s}`))));
      select.addEventListener("change", () => {
        const stage = select.value as ShortlistStage;
        store.writeShortlist(setStage(store.readShortlist(), item.listingId, stage, new Date().toISOString()));
        pill.className = `stage-pill stage-pill--${stage}`;
        pill.firstElementChild?.replaceWith(stageIcon(stage));
        announce(t("me.shortlist.stageChanged", { name, stage: t(`stage.${stage}`) }));
        refreshBadge();
      });
      pill.append(select, icon("chevron-down"));
      const first = i === 0;
      const last = i === items.length - 1;
      const up = h("button", { type: "button", class: "btn btn--icon", "aria-label": t("me.shortlist.moveUp", { name }), "aria-disabled": first ? "true" : null, "data-testid": "shortlist-up", onclick: () => move(item.listingId, -1) }, icon("arrow-up"));
      const down = h("button", { type: "button", class: "btn btn--icon", "aria-label": t("me.shortlist.moveDown", { name }), "aria-disabled": last ? "true" : null, "data-testid": "shortlist-down", onclick: () => move(item.listingId, 1) }, icon("arrow-down"));
      up.dataset["id"] = item.listingId;
      down.dataset["id"] = item.listingId;
      const link = h("a", { href: `#/listing/${encodeURIComponent(item.listingId)}`, "data-focus-key": `sl:${item.listingId}`, "data-id": item.listingId }, name);
      ol.append(
        h(
          "li",
          { class: "card shortlist__item", "data-testid": "shortlist-item" },
          h("h3", { class: "card__title" }, link),
          l ? h("p", { class: "meta" }, h("span", null, l.provider), deadlineLines(l.deadline, today)) : h("p", { class: "meta" }, t("me.shortlist.missing")),
          h("div", { class: "stage-row" }, h("label", { for: selId, class: "label" }, t("me.shortlist.stage.label", { name })), pill),
          h("div", { class: "row" }, up, down, h("button", { type: "button", class: "btn btn--text", "data-id": item.listingId, "data-role": "remove", onclick: () => remove(item.listingId) }, t("me.shortlist.remove", { name }))),
        ),
      );
    });
    shortlistSection.replaceChildren(
      head,
      h("p", { class: "hint" }, t("me.shortlist.count", { count: items.length })),
      h("p", { class: "hint" }, t("me.shortlist.reorderHint")),
      undoRow,
      ...(loadFailed ? [errorState({ title: t("matches.error.title"), body: t("matches.error.body"), onRetry: loadListings })] : []),
      ol,
    );
    if (focus && focus !== "empty") {
      const sel = focus.what === "name" ? `a[data-id="${CSS.escape(focus.id)}"]` : focus.what === "remove" ? `button[data-role="remove"][data-id="${CSS.escape(focus.id)}"]` : `button[data-testid="shortlist-${focus.what}"][data-id="${CSS.escape(focus.id)}"]`;
      shortlistSection.querySelector<HTMLElement>(sel)?.focus();
    }
  }

  function move(id: string, dir: -1 | 1) {
    const r = moveItem(store.readShortlist(), id, dir);
    if (!r) return; // already at the end: aria-disabled does nothing
    undoRow.replaceChildren();
    store.writeShortlist(r.list);
    const total = r.list.length;
    // Focus stays on the pressed button; if it just reached an end, it goes to the other Move button.
    const reachedEnd = r.to === 0 || r.to === total - 1;
    const stillOk = dir === -1 ? r.to !== 0 : r.to !== total - 1;
    renderShortlist({ id, what: stillOk || !reachedEnd ? (dir === -1 ? "up" : "down") : dir === -1 ? "down" : "up" });
    const item = findItem(r.list, id);
    announce(t("me.shortlist.moved", { name: item ? nameOf(item) : id, position: r.to + 1, total }));
    refreshBadge();
  }

  function remove(id: string) {
    const list = store.readShortlist();
    const r = removeItem(list, id);
    if (!r) return;
    const name = nameOf(r.item);
    store.writeShortlist(r.list);
    const neighbour = r.list[r.index] ?? r.list[r.index - 1];
    renderShortlist(neighbour ? { id: neighbour.listingId, what: "name" } : "empty");
    refreshBadge();
    undoRow.replaceChildren(
      h("span", null, t("me.shortlist.removed", { name })), // the row is the status region: one announcement
      h("button", { type: "button", class: "btn btn--text", onclick: () => {
        store.writeShortlist(insertAt(store.readShortlist(), r.item, r.index));
        undoRow.replaceChildren();
        renderShortlist({ id: r.item.listingId, what: "name" });
        announce(t("me.shortlist.restored", { name }));
        refreshBadge();
      } }, t("me.shortlist.undo")),
    );
  }

  const refreshBadge = () => {
    // The tab bar listens to store changes; this only exists so views can force a refresh.
  };

  function loadListings() {
    loadFailed = false;
    listings = null;
    renderShortlist();
    getListings().then(
      (l) => { listings = l; renderShortlist(); ctx.restore(); },
      () => { loadFailed = true; renderShortlist(); ctx.restore(); },
    );
  }

  // ================= install =================
  const renderInstall = () => {
    const kids: Node[] = [installHeading];
    if (isStandalone()) kids.push(h("p", null, t("me.install.installed")));
    else if (canPromptNow()) {
      kids.push(h("p", null, t("me.install.android.body")), h("button", { type: "button", class: "btn btn--primary", onclick: () => void prompt() }, t("me.install.android.cta")));
    } else if (isIOS()) {
      kids.push(
        h("h3", { class: "card__title" }, t("me.install.ios.title")),
        h("ol", { class: "steps" }, h("li", null, t("me.install.ios.step1"), " ", icon("share", t("me.install.shareIcon.alt"))), h("li", null, t("me.install.ios.step2")), h("li", null, t("me.install.ios.step3"))),
        ...(isIOSSafariBrowser() ? [] : [h("p", { class: "hint" }, t("me.install.ios.note"))]),
      );
    } else kids.push(h("p", null, t("me.install.android.fallback")));
    installSection.replaceChildren(...kids);
  };

  // ================= help =================
  const fitBodyId = nextId("fit-body");
  const fitBody = h("p", { id: fitBodyId, class: "disclosure__body" }, t("me.help.fit.body"));
  fitBody.hidden = true;
  const fitToggle = h("button", { type: "button", class: "btn btn--text", "aria-expanded": "false", "aria-controls": fitBodyId }, t("me.help.fit"));
  fitToggle.addEventListener("click", () => {
    const open = fitToggle.getAttribute("aria-expanded") !== "true";
    fitToggle.setAttribute("aria-expanded", String(open));
    fitBody.hidden = !open;
  });
  helpSection.append(h("ul", { class: "plain-list" },
    h("li", null, h("a", { class: "btn btn--text", href: "#/scorecard", "data-testid": "me-scorecard" }, store.readScorecard() ? t("me.help.scorecard.see") : t("me.help.scorecard.take"))),
    h("li", null, h("a", { class: "btn btn--text", href: `#/learn/${SCAM_GUIDE_SLUG}` }, t("me.help.scam"))),
    h("li", null, fitToggle, fitBody),
    h("li", null, h("a", { class: "btn btn--text", href: WEBSITE_URL, target: "_blank", rel: "noopener noreferrer" }, t("me.help.website"), h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`), icon("external"))),
  ));

  // ================= your data =================
  const renderData = () => {
    const kids: Node[] = [h("h2", { id: "data-h", class: "section-title" }, t("me.data.title")), h("p", null, t("me.data.body"))];
    if (store.hasAnyData()) {
      const del = h("button", { type: "button", class: "btn btn--danger btn--block", "data-testid": "data-delete" }, icon("trash"), t("me.data.delete"));
      del.addEventListener("click", () =>
        openConfirm({
          title: t("me.delete.title"),
          body: t("me.delete.body"),
          confirmLabel: t("me.delete.confirm"),
          opener: del,
          onConfirm: () => {
            store.clearMyData();
            announce(t("me.delete.done"));
            ctx.navigate("#/welcome");
          },
        }),
      );
      kids.push(del);
    }
    dataSection.replaceChildren(...kids);
  };

  main.replaceChildren(h("div", { class: "view view--fade" }, banner(), h1, profileSection, planSection, accountSection, shortlistSection, installSection, helpSection, dataSection, pageFooter()));
  ctx.setTitle(t("title.me"));
  renderProfile();
  renderPlan();
  renderInstall();
  renderData();
  const target = ctx.takeFocusTarget();
  if (target === "me-help") {
    ctx.ready(helpHeading);
    helpHeading.scrollIntoView();
  } else if (target === "me-install") {
    ctx.ready(installHeading);
    installHeading.scrollIntoView();
  } else ctx.ready(h1);
  loadListings();
  const off = onInstallChange(renderInstall);
  const offStore = store.onChange(() => { renderData(); renderPlan(); });
  return { destroy: () => { off(); offStore(); } };
};
