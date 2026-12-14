// Pricing and FAQ inside the app (Menu -> Pricing, Menu -> FAQ), so founders stay in the app.
// Words and layout follow the website's #pricing and #faq sections (fanmco.netlify.app), adapted to the app's
// guardrails: no "first", "only" or "guarantee", and listings are not called verified while they aren't.
// Paid buttons open the website's no-payment reservation form until sign-in and Stripe exist.
import type { View } from "./ctx.ts";
import { h, icon } from "./dom.ts";
import { t } from "./i18n.ts";
import { RESERVE_URL } from "./plans.ts";
import { WEBSITE } from "./topbar.ts";

export type Billing = "monthly" | "annual";
let billing: Billing = "monthly";

/** The Monthly | Annual switch remembers its choice while the app is open. */
export function resetPricing(): void {
  billing = "monthly";
}

function external(label: string, href: string, cls: string, testid: string): HTMLElement {
  return h(
    "a",
    { class: cls, href, target: "_blank", rel: "noopener noreferrer", "data-testid": testid },
    label, h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`), icon("external"),
  );
}

function list(prefix: string, count: number, cls = "price-card__list"): HTMLElement {
  return h("ul", { class: cls }, ...Array.from({ length: count }, (_, i) => h("li", null, t(`${prefix}.b${i + 1}`))));
}

function price(amount: string, per: string, sub: string): HTMLElement[] {
  return [
    h("p", { class: "price-card__price" }, h("span", { class: "price-card__amount" }, amount), h("span", { class: "price-card__per" }, per)),
    h("p", { class: "price-card__sub" }, sub),
  ];
}

export const viewPricing: View = (main, ctx) => {
  const hasProfile = ctx.store.readProfile() !== null;
  const h1 = h("h1", { class: "page-title pricing__title", tabindex: "-1" }, t("pricing.title"), " ", h("em", null, t("pricing.title.accent")));

  // The Monthly | Annual switch changes the Member and Level Up prices, as on the website.
  const memberBody = h("div", { class: "price-card__member" });
  const levelUpBody = h("div", { class: "price-card__member" });
  const renderMember = () => {
    memberBody.replaceChildren(...price(t(`pricing.member.price.${billing}`), t(`pricing.member.per.${billing}`), t(`pricing.member.sub.${billing}`)));
    levelUpBody.replaceChildren(...price(t(`pricing.levelup.price.${billing}`), t(`pricing.levelup.per.${billing}`), t(`pricing.levelup.sub.${billing}`)));
  };
  const toggles: HTMLButtonElement[] = [];
  const toggle = (b: Billing) => {
    const btn = h(
      "button",
      { type: "button", class: "switch__item", "aria-pressed": String(billing === b), "data-testid": `pricing-${b}`,
        onclick: () => {
          billing = b;
          for (const x of toggles) x.setAttribute("aria-pressed", String(x.dataset.billing === b));
          renderMember();
        } },
      t(`pricing.${b}`),
    ) as HTMLButtonElement;
    btn.dataset.billing = b;
    toggles.push(btn);
    return btn;
  };
  renderMember();

  const founding = h(
    "section",
    { class: "price-founding", "aria-labelledby": "price-founding-title", "data-testid": "price-founding" },
    h("h2", { id: "price-founding-title", class: "price-founding__title" }, t("pricing.founding.title"), " — ", h("em", null, t("pricing.founding.price"))),
    h("div", { class: "price-founding__body" },
      h("p", null, t("pricing.founding.body")),
      external(t("pricing.founding.cta"), RESERVE_URL, "btn btn--primary", "pricing-founding-cta"),
    ),
  );
  const ninety = h(
    "section",
    { class: "price-ninety", "aria-labelledby": "price-ninety-title" },
    h("h3", { id: "price-ninety-title", class: "kicker" }, t("pricing.ninety.title")),
    h("ul", { class: "price-ninety__list" }, ...[1, 2, 3, 4].map((n) => h("li", null, icon("check"), t(`pricing.ninety.b${n}`)))),
    h("p", { class: "price-note" }, t("pricing.ninety.note")),
  );

  const free = h(
    "section",
    { class: "price-card", "aria-labelledby": "price-free", "data-testid": "price-free" },
    h("h2", { id: "price-free", class: "kicker price-card__name" }, t("pricing.free.name")),
    ...price(t("pricing.free.price"), "", t("pricing.free.sub")),
    list("pricing.free", 5),
    hasProfile
      ? h("p", { class: "price-card__current", "data-testid": "pricing-current" }, icon("check"), t("pricing.free.current"))
      : h("a", { class: "btn btn--secondary btn--block", href: "#/welcome" }, t("plan.startFree")),
  );

  const member = h(
    "section",
    { class: "price-card price-card--member", "aria-labelledby": "price-member", "data-testid": "price-member" },
    h("div", { class: "price-card__head" },
      h("h2", { id: "price-member", class: "kicker price-card__name" }, t("pricing.member.name")),
      h("span", { class: "price-card__badge" }, t("pricing.member.badge")),
    ),
    memberBody,
    h("p", { class: "price-card__why" }, t("pricing.member.why")),
    list("pricing.member", 8),
    external(t("pricing.member.cta"), RESERVE_URL, "btn btn--primary btn--block", "pricing-member-cta"),
  );

  const levelUp = h(
    "section",
    { class: "price-card", "aria-labelledby": "price-levelup", "data-testid": "price-levelup" },
    h("div", { class: "price-card__head" },
      h("h2", { id: "price-levelup", class: "kicker price-card__name" }, t("pricing.levelup.name")),
      h("span", { class: "price-card__badge price-card__badge--ink" }, t("pricing.levelup.badge")),
    ),
    levelUpBody,
    list("pricing.levelup", 6),
    h("p", { class: "price-card__dropin" }, t("pricing.levelup.dropin")),
    external(t("pricing.levelup.cta"), RESERVE_URL, "btn btn--secondary btn--block", "pricing-levelup-cta"),
  );

  // Level Up in detail: the monthly intensives and the quarterly Circle (the website's #levelup section).
  const intensives = h(
    "section",
    { class: "price-intensives", "aria-labelledby": "price-intensives-title", "data-testid": "price-intensives" },
    h("p", { class: "kicker" }, t("pricing.intensives.kicker")),
    h("h2", { id: "price-intensives-title", class: "price-intensives__title" }, t("pricing.intensives.title"), " ", h("em", null, t("pricing.intensives.title.accent"))),
    h("p", null, t("pricing.intensives.body")),
    ...price(t("pricing.intensives.price"), t("pricing.intensives.per"), t("pricing.intensives.sub")),
    h("h3", { class: "sr-only" }, t("pricing.intensives.schedule")),
    h("ol", { class: "price-intensives__list" },
      ...[1, 2, 3, 4, 5, 6].map((n) => h("li", { class: "price-intensives__item" },
        h("span", { class: "price-intensives__month" }, t(`pricing.intensives.m${n}`)),
        h("span", { class: "price-intensives__topic" }, t(`pricing.intensives.t${n}`)),
        h("span", { class: "price-intensives__done" }, t(`pricing.intensives.d${n}`)),
      )),
    ),
    h("p", { class: "price-note" }, t("pricing.intensives.repeat")),
    h("h3", { class: "price-intensives__circle" }, t("pricing.circle.title"), " ", h("em", null, t("pricing.circle.title.accent"))),
    h("p", null, t("pricing.circle.body")),
    h("div", { class: "stack" },
      external(t("pricing.intensives.apply"), RESERVE_URL, "btn btn--on-dark", "pricing-intensives-apply"),
      external(t("pricing.intensives.dropin"), RESERVE_URL, "btn btn--on-dark-outline", "pricing-intensives-dropin"),
    ),
    h("p", { class: "price-note" }, t("pricing.intensives.note")),
  );

  const fund = h(
    "section",
    { class: "price-card price-fund", "aria-labelledby": "price-fund-title", "data-testid": "price-fund" },
    h("p", { class: "kicker" }, t("pricing.fund.kicker")),
    h("h2", { id: "price-fund-title", class: "price-fund__title" }, t("pricing.fund.title"), " ", h("em", null, t("pricing.fund.title.accent"))),
    h("p", null, t("pricing.fund.body")),
    h("p", { class: "price-note" }, t("pricing.fund.note")),
    external(t("pricing.fund.cta"), `${WEBSITE}#partners`, "btn btn--forest", "pricing-fund-cta"),
  );

  main.replaceChildren(
    h(
      "div",
      { class: "view view--fade pricing" },
      h("p", { class: "kicker kicker--accent" }, t("pricing.kicker")),
      h1,
      h("div", { class: "switch switch--inline", role: "group", "aria-label": t("pricing.billing") }, toggle("monthly"), toggle("annual")),
      founding,
      ninety,
      free,
      member,
      levelUp,
      intensives,
      h("p", { class: "hint", "data-testid": "pricing-note" }, t("pricing.note")),
      fund,
      h("p", { class: "hint pricing__honest" }, t("pricing.honest")),
      h("p", { class: "pricing__faq" }, h("a", { href: "#/faq", "data-testid": "pricing-faq" }, t("pricing.faq"))),
    ),
  );
  ctx.setTitle(t("title.pricing"));
  ctx.ready(h1);
};

export const FAQ_COUNT = 12;

export const viewFaq: View = (main, ctx) => {
  const h1 = h("h1", { class: "page-title pricing__title", tabindex: "-1" }, t("faq.title"), " ", h("em", null, t("faq.title.accent")));
  const items = Array.from({ length: FAQ_COUNT }, (_, i) => {
    const n = i + 1;
    return h(
      "details",
      { class: "faq__item", "data-testid": "faq-item" },
      h("summary", { class: "faq__q" }, h("span", null, t(`faq.q${n}`)), h("span", { class: "faq__mark", "aria-hidden": "true" })),
      h("div", { class: "faq__a" },
        h("p", null, t(`faq.a${n}`)),
        n === FAQ_COUNT ? external(t("faq.partner.cta"), `${WEBSITE}#partners`, "faq__link", "faq-partner") : null,
      ),
    );
  });
  main.replaceChildren(
    h(
      "div",
      { class: "view view--fade faq" },
      h("p", { class: "kicker kicker--accent" }, t("faq.kicker")),
      h1,
      h("div", { class: "faq__list" }, ...items),
      h("p", { class: "pricing__faq" }, h("a", { href: "#/pricing", "data-testid": "faq-pricing" }, t("faq.more"))),
    ),
  );
  ctx.setTitle(t("title.faq"));
  ctx.ready(h1);
};
