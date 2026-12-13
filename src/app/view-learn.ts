// Learn list and guide pages.
import { banner, emptyState, errorState, pageFooter, pageHeading, renameHeading, skeletonLines } from "./components.ts";
import type { View } from "./ctx.ts";
import { getGuides } from "./data.ts";
import type { Guide } from "./data.ts";
import { h, icon } from "./dom.ts";
import { hasKey, t } from "./i18n.ts";
import { isOffline } from "./chrome.ts";
import { backLabelKey } from "./router.ts";

export const viewLearn: View = (main, ctx) => {
  const h1 = pageHeading(t("learn.title"));
  const body = h("div");
  main.replaceChildren(h("div", { class: "view view--fade" }, banner(), h1, h("p", null, t("learn.intro")), body, pageFooter()));
  ctx.setTitle(t("title.learn"));
  ctx.ready(h1);

  const load = () => {
    body.replaceChildren(h("ul", { class: "card-list", "aria-busy": "true", "aria-label": t("state.loading") }, Array.from({ length: 4 }, () => h("li", { class: "card skeleton-card", "aria-hidden": "true" }, h("span", { class: "skeleton skeleton--title" }), h("span", { class: "skeleton skeleton--line" })))));
    getGuides().then(
      (guides) => {
        if (guides.length === 0) {
          body.replaceChildren(emptyState({ title: t("learn.empty.title"), body: t("learn.empty.body") }));
        } else {
          body.replaceChildren(
            h("ul", { class: "card-list", "aria-label": t("learn.title") }, guides.map((g) =>
              h("li", { class: "card guide-row" }, h("a", { class: "match-card__link", href: `#/learn/${encodeURIComponent(g.slug)}`, "data-focus-key": `guide:${g.slug}` }, h("div", { class: "guide-row__text" }, h("h2", { class: "guide-row__title" }, g.title), h("span", { class: "guide-row__summary" }, g.summary)), icon("chevron-right"))))),
          );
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
    article.append(h("p", { class: "guide__summary" }, guide.summary), content);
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
