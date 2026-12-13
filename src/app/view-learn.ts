// Learn list and guide pages.
import { banner, emptyState, errorState, pageFooter, pageHeading, renameHeading, skeletonLines } from "./components.ts";
import type { View } from "./ctx.ts";
import { getGuides } from "./data.ts";
import type { Guide } from "./data.ts";
import { h, icon } from "./dom.ts";
import { hasKey, t } from "./i18n.ts";
import { isOffline } from "./chrome.ts";
import { backLabelKey } from "./router.ts";

// Resource topics in chip order. Must match GUIDE_TOPICS in scripts/build.mjs.
export const TOPICS = ["funding", "money", "marketing", "legal", "brand", "taxes", "team"] as const;
const FEATURED_SLUG = "spot-funding-scams";
export const WEBSITE_URL = "https://fanmco.netlify.app/";

// Remembered while the app is open, so Back from an article returns to the same filter.
let currentTopic = "all";

/** Articles for a topic, in reading order: topic order first, then title. Pure, for tests. */
export function filterGuides(guides: Guide[], topic: string): Guide[] {
  const order = (g: Guide) => {
    const i = (TOPICS as readonly string[]).indexOf(g.topic);
    return i < 0 ? TOPICS.length : i;
  };
  return guides
    .filter((g) => topic === "all" || g.topic === topic)
    .slice()
    .sort((a, b) => order(a) - order(b) || a.title.localeCompare(b.title));
}

function topicLabel(topic: string): string {
  const key = `learn.topic.${topic}`;
  return hasKey(key) ? t(key) : topic;
}

function articleCard(g: Guide, featured: boolean): HTMLElement {
  return h(
    "li",
    { class: featured ? "card article-card article-card--featured" : "card article-card" },
    h(
      "a",
      { class: "article-card__link", href: `#/learn/${encodeURIComponent(g.slug)}`, "data-focus-key": `guide:${g.slug}` },
      featured ? h("span", { class: "article-card__flag" }, t("learn.featured")) : null,
      h("span", { class: "kicker" }, `${topicLabel(g.topic)} · ${t("learn.readTime", { count: g.minutes })}`),
      h("h2", { class: "article-card__title" }, g.title),
      h("span", { class: "article-card__summary" }, g.summary),
    ),
  );
}

export const viewLearn: View = (main, ctx) => {
  const h1 = pageHeading(t("learn.title"));
  const chips = h("div", { class: "chips", role: "group", "aria-label": t("learn.filter.label") });
  const count = h("p", { class: "meta", role: "status", "aria-live": "polite" });
  const body = h("div");
  const website = h(
    "aside",
    { class: "website-card" },
    h("h2", { class: "section-title" }, t("learn.website.title")),
    h("p", null, t("learn.website.body")),
    h("a", { class: "btn btn--secondary", href: WEBSITE_URL, target: "_blank", rel: "noopener noreferrer" }, t("learn.website.cta"), h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`), icon("external")),
  );
  const fundingPath = h(
    "a",
    { class: "card path-card", href: "#/funding/all", "data-testid": "learn-funding-path" },
    h("span", { class: "path-card__text" }, h("strong", null, t("learn.funding.title")), h("span", null, t("learn.funding.body")), h("span", { class: "path-card__cta" }, t("learn.funding.cta"))),
    icon("chevron-right"),
  );
  main.replaceChildren(h("div", { class: "view view--fade" }, banner(), h1, h("p", { class: "explainer" }, t("learn.intro")), fundingPath, chips, count, body, website, pageFooter()));
  ctx.setTitle(t("title.learn"));
  ctx.ready(h1);

  let all: Guide[] = [];
  const render = () => {
    chips.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset["topic"] === currentTopic)));
    const list = filterGuides(all, currentTopic);
    count.textContent = t("learn.count", { count: list.length });
    if (list.length === 0) {
      body.replaceChildren(emptyState({ title: t("learn.empty.title"), body: t("learn.empty.body") }));
      return;
    }
    const featured = currentTopic === "all" ? list.find((g) => g.slug === FEATURED_SLUG) : undefined;
    const rest = featured ? list.filter((g) => g !== featured) : list;
    body.replaceChildren(
      h("ul", { class: "card-list article-list", "aria-label": t("learn.title") }, featured ? articleCard(featured, true) : null, rest.map((g) => articleCard(g, false))),
    );
  };
  const buildChips = () => {
    const present = new Set(all.map((g) => g.topic));
    const topics = ["all", ...TOPICS.filter((x) => present.has(x))];
    chips.replaceChildren(
      ...topics.map((topic) =>
        h("button", {
          type: "button", class: "chip", "data-topic": topic, "aria-pressed": "false",
          onclick: () => { currentTopic = topic; render(); },
        }, topic === "all" ? t("learn.filter.all") : topicLabel(topic)),
      ),
    );
    if (!topics.includes(currentTopic)) currentTopic = "all";
  };

  const load = () => {
    body.replaceChildren(h("ul", { class: "card-list", "aria-busy": "true", "aria-label": t("state.loading") }, Array.from({ length: 4 }, () => h("li", { class: "card skeleton-card", "aria-hidden": "true" }, h("span", { class: "skeleton skeleton--title" }), h("span", { class: "skeleton skeleton--line" })))));
    getGuides().then(
      (guides) => {
        all = guides;
        if (guides.length === 0) {
          chips.replaceChildren();
          body.replaceChildren(emptyState({ title: t("learn.empty.title"), body: t("learn.empty.body") }));
        } else {
          buildChips();
          render();
        }
        ctx.restore();
      },
      () => {
        body.replaceChildren(errorState({ title: t("learn.error.title"), body: t("learn.error.body"), onRetry: load }));
        ctx.restore();
      },
    );
  };
  load();
};

/** Marks the "Do this this week" paragraph as a callout, demotes stray h1s and flags external links. */
export function decorateGuide(container: HTMLElement, weekLabel: string): void {
  container.querySelectorAll("h1").forEach((old) => {
    const h2 = document.createElement("h2");
    h2.append(...Array.from(old.childNodes));
    old.replaceWith(h2);
  });
  container.querySelectorAll("p").forEach((p) => {
    const first = p.firstElementChild;
    if (first && first.tagName === "STRONG" && (first.textContent ?? "").trim().startsWith(weekLabel)) {
      p.classList.add("callout");
      p.prepend(icon("check"));
    }
  });
  container.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    if (/^https?:\/\//i.test(href) && !href.startsWith(location.origin)) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
      a.append(h("span", { class: "sr-only" }, ` ${t("common.opensNewTab")}`), icon("external")); // a visible cue as well
    }
  });
}

export const viewGuide: View = (main, ctx) => {
  const slug = ctx.route.name === "guide" ? ctx.route.slug : "";
  const backKey = backLabelKey(ctx.prev, "nav.back.learn");
  const backHash = backKey === "nav.back.home" ? "#/home" : "#/learn";
  const back = h("a", { class: "back-link", href: backHash, onclick: (e: Event) => { e.preventDefault(); ctx.goBack(backHash); } }, icon("chevron-left"), t(backKey));
  const h1 = h("h1", { class: "page-title", tabindex: "-1" }, t("state.loading"));
  const body = h("div", { "aria-busy": "true" }, skeletonLines(6));
  main.replaceChildren(h("div", { class: "view view--push" }, back, banner(), h1, body, pageFooter()));
  ctx.setTitle(t("state.loading"));
  ctx.ready(h1);

  const show = (guide: Guide) => {
    renameHeading(h1, guide.title);
    ctx.setTitle(t("title.guide", { title: guide.title }));
    const article = h("article", { class: "guide" });
    // innerHTML is used here and ONLY here. guide.html is build output from our own repo markdown
    // (content/guides/*.md through marked in scripts/build.mjs), served from our own origin.
    // It never contains member input, model output or third-party content.
    const content = h("div", { class: "guide__body" });
    content.innerHTML = guide.html;
    decorateGuide(content, t("home.week.title"));
    article.append(h("p", { class: "kicker" }, `${topicLabel(guide.topic)} · ${t("learn.readTime", { count: guide.minutes })}`), h("p", { class: "guide__summary" }, guide.summary), content);
    if (hasKey("learn.guide.disclaimer")) article.append(h("p", { class: "disclaimer" }, t("learn.guide.disclaimer")));
    body.replaceChildren(article);
    body.setAttribute("aria-busy", "false");
    ctx.restore();
  };

  const load = () => {
    getGuides().then(
      (guides) => {
        const g = guides.find((x) => x.slug === slug);
        if (g) return show(g);
        renameHeading(h1, t("learn.guide.notFound.title"));
        ctx.setTitle(t("learn.guide.notFound.title"));
        body.setAttribute("aria-busy", "false");
        body.replaceChildren(h("p", null, t("learn.guide.notFound.body")), h("a", { class: "btn btn--primary", href: "#/learn" }, t("learn.guide.notFound.cta")));
      },
      () => {
        body.setAttribute("aria-busy", "false");
        renameHeading(h1, t("learn.error.title"));
        ctx.setTitle(t("learn.error.title"));
        body.replaceChildren(isOffline() ? h("p", null, t("learn.guide.offline")) : errorState({ title: t("learn.error.title"), body: t("learn.error.body"), onRetry: load }));
      },
    );
  };
  load();
};
