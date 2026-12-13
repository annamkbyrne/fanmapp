// FANM app entry. Plain TypeScript and DOM. Boots the shell, then routes by hash.
import { isoDateLocal } from "../shared/matcher.ts";
import { onUpdateAvailable, applyUpdate, registerServiceWorker } from "../pwa/register.ts";
import { clearToast, forgetBanners, refreshBanners, showUpdateToast } from "./chrome.ts";
import type { Ctx, View } from "./ctx.ts";
import { getListings, getMessages } from "./data.ts";
import { setMessages, t } from "./i18n.ts";
import { deadlineBadgeCount } from "./logic.ts";
import { nextNav, parseHash, previousRoute, resolveRoute, routeHash, tabFor } from "./router.ts";
import type { Nav, Route } from "./router.ts";
import { createStore } from "./store.ts";
import { buildTabbar, updateTabbar } from "./tabbar.ts";
import { viewFunding, resetFundingFilters } from "./view-funding.ts";
import { viewHome } from "./view-home.ts";
import { viewGuide, viewLearn } from "./view-learn.ts";
import { viewListing } from "./view-listing.ts";
import { viewMe } from "./view-me.ts";
import { viewOnboarding } from "./view-onboarding.ts";


function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked (private mode, policy)
  }
}

const uuid = () => crypto.randomUUID();
const store = createStore(safeStorage(), uuid);

const main = document.getElementById("main") as HTMLElement;
const tabbarEl = document.getElementById("tabbar") as HTMLElement;

let nav: Nav = { stack: [], pos: -1 };
let destroyView: (() => void) | null = null;
let lastOpener: string | null = null;
let pendingFocusTarget: string | null = null;
const scrollByHash = new Map<string, number>();
const openerByHash = new Map<string, string>();
let currentHash = "";
let currentRoute: Route = { name: "unknown" };
let currentPrev: Route | null = null;

const VIEWS: Record<string, View> = {
  home: viewHome,
  funding: viewFunding,
  learn: viewLearn,
  guide: viewGuide,
  me: viewMe,
  onboarding: viewOnboarding,
  listing: viewListing,
};

function setTitle(text: string): void {
  document.title = `${text} · ${t("common.appName")}`;
}

async function refreshBadge(): Promise<void> {
  let count = 0;
  try {
    count = deadlineBadgeCount(store.readShortlist(), await getListings(), isoDateLocal(new Date()));
  } catch {
    count = 0; // listings didn't load: no badge rather than a wrong one
  }
  updateTabbar(tabbarEl, tabFor(currentRoute, currentPrev), count);
}

function makeCtx(route: Route, dir: string): Ctx {
  const hash = currentHash;
  const isBack = dir === "back";
  return {
    route,
    isBack,
    prev: currentPrev,
    store,
    setTitle,
    ready(h1) {
      window.scrollTo(0, 0);
      h1.focus({ preventScroll: true });
    },
    restore() {
      if (!isBack || hash !== currentHash) return;
      const y = scrollByHash.get(hash);
      const key = openerByHash.get(hash);
      const opener = key ? main.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(key)}"]`) : null;
      if (opener) opener.focus({ preventScroll: true });
      if (y !== undefined) window.scrollTo(0, y);
      scrollByHash.delete(hash);
      openerByHash.delete(hash);
    },
    navigate(to) {
      if (location.hash === to) route_();
      else location.hash = to;
    },
    goBack(fallback) {
      if (nav.pos > 0) history.back();
      else location.hash = fallback;
    },
    takeFocusTarget() {
      const v = pendingFocusTarget;
      pendingFocusTarget = null;
      return v;
    },
  };
}

function route_(): void {
  const hasProfile = store.readProfile() !== null;
  const parsed = parseHash(location.hash);
  const resolved = resolveRoute(parsed, hasProfile);
  const canonical = routeHash(resolved);
  if (location.hash !== canonical) {
    location.replace(canonical);
    return; // hashchange fires and we come back here
  }

  // Remember where she was (scroll and which card she used) before leaving.
  if (currentHash) {
    scrollByHash.set(currentHash, window.scrollY);
    if (lastOpener) openerByHash.set(currentHash, lastOpener);
  }
  lastOpener = null;

  const step = nextNav(nav, canonical);
  nav = step.nav;
  if (step.dir === "same" && currentHash === canonical) return;
  destroyView?.();
  destroyView = null;
  clearToast();
  forgetBanners();
  if (resolved.name !== "funding" && resolved.name !== "listing") resetFundingFilters();

  currentHash = canonical;
  currentRoute = resolved;
  currentPrev = previousRoute(nav);
  document.body.classList.toggle("is-onboarding", resolved.name === "onboarding");
  tabbarEl.hidden = resolved.name === "onboarding";
  updateTabbar(tabbarEl, tabFor(resolved, currentPrev), 0);

  const view = VIEWS[resolved.name] ?? viewHome;
  main.replaceChildren();
  main.className = "";
  const result = view(main, makeCtx(resolved, step.dir));
  destroyView = result && result.destroy ? result.destroy : null;
  void refreshBadge();
}

function boot(): void {
  // Skip link must not change the hash (it is the router's state).
  const skip = document.getElementById("skip-link");
  if (skip) {
    skip.textContent = t("common.skipToContent");
    skip.addEventListener("click", (e) => {
      e.preventDefault();
      main.focus();
    });
  }
  buildTabbar(tabbarEl);

  // Remember which card or row opened a screen, for focus on Back.
  main.addEventListener(
    "click",
    (e) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-focus-key]");
      lastOpener = el?.dataset["focusKey"] ?? null;
    },
    true,
  );
  // Footer "Get help" and the install link ask a heading to receive focus.
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-focus-target]");
    if (!a) return;
    pendingFocusTarget = a.dataset["focusTarget"] ?? null;
    if (currentRoute.name === "me" && a.getAttribute("href") === "#/me") {
      // Already on Me: the hash doesn't change, so move focus here.
      e.preventDefault();
      const el = document.getElementById(pendingFocusTarget === "me-install" ? "install-h" : "me-help");
      pendingFocusTarget = null;
      el?.focus();
      el?.scrollIntoView();
    }
  });

  window.addEventListener("hashchange", route_);
  window.addEventListener("online", refreshBanners);
  window.addEventListener("offline", refreshBanners);
  store.onChange(() => void refreshBadge());

  registerServiceWorker();
  onUpdateAvailable(() => showUpdateToast(applyUpdate));
  route_();
}

// The words all come from /data/microcopy.json. If it can't load at all (offline on the very first
// visit), there is nothing honest to show but a plain retry.
getMessages().then(
  (messages) => {
    setMessages(messages);
    boot();
  },
  () => {
    const p = document.createElement("p");
    p.className = "boot-error";
    p.textContent = "Something went wrong. Check your signal and reload.";
    main.replaceChildren(p);
  },
);
