// Hash router: pure parsing, redirects and back/forward detection. No DOM.

export type Route =
  | { name: "home" }
  | { name: "funding" }
  | { name: "programs" }
  | { name: "village" }
  | { name: "mentors" }
  | { name: "mentor"; id: string }
  | { name: "pods" }
  | { name: "pod"; id: string }
  | { name: "learn" }
  | { name: "guide"; slug: string }
  | { name: "me" }
  | { name: "scorecard" }
  | { name: "agents" }
  | { name: "agent"; id: string }
  | { name: "onboarding" }
  | { name: "welcome" }
  | { name: "plan" }
  | { name: "pricing" }
  | { name: "faq" }
  | { name: "listing"; id: string }
  | { name: "unknown" };

function decode(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

/** "#/listing/abc" -> { name: "listing", id: "abc" }. An empty hash is Home. */
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "").split("?")[0] ?? "";
  const parts = path.split("/").filter((p) => p !== "");
  if (parts.length === 0) return { name: "home" };
  const [first, second, ...extra] = parts;
  if (extra.length > 0) return { name: "unknown" };
  const arg = second === undefined ? undefined : decode(second);
  switch (first) {
    case "funding":
      if (second === undefined) return { name: "funding" };
      return second === "all" ? { name: "programs" } : { name: "unknown" };
    case "home":
    case "me":
    case "onboarding":
    case "welcome":
    case "plan":
    case "pricing":
    case "faq":
    case "scorecard":
      return second === undefined ? { name: first } : { name: "unknown" };
    case "learn":
      if (second === undefined) return { name: "learn" };
      return arg ? { name: "guide", slug: arg } : { name: "unknown" };
    case "listing":
      return arg ? { name: "listing", id: arg } : { name: "unknown" };
    case "village":
      if (second === undefined) return { name: "village" };
      return second === "mentors" ? { name: "mentors" } : second === "pods" ? { name: "pods" } : { name: "unknown" };
    case "mentor":
      return arg ? { name: "mentor", id: arg } : { name: "unknown" };
    case "pod":
      return arg ? { name: "pod", id: arg } : { name: "unknown" };
    case "agents":
      if (second === undefined) return { name: "agents" };
      return arg ? { name: "agent", id: arg } : { name: "unknown" };
    default:
      return { name: "unknown" };
  }
}

export function routeHash(r: Route): string {
  switch (r.name) {
    case "guide":
      return `#/learn/${encodeURIComponent(r.slug)}`;
    case "listing":
      return `#/listing/${encodeURIComponent(r.id)}`;
    case "agent":
      return `#/agents/${encodeURIComponent(r.id)}`;
    case "programs":
      return "#/funding/all";
    case "mentors":
      return "#/village/mentors";
    case "pods":
      return "#/village/pods";
    case "mentor":
      return `#/mentor/${encodeURIComponent(r.id)}`;
    case "pod":
      return `#/pod/${encodeURIComponent(r.id)}`;
    case "unknown":
      return "#/home";
    default:
      return `#/${r.name}`;
  }
}

/** Applies the redirect rules (flows 1.4). Returns the route to actually show. */
export function resolveRoute(r: Route, hasProfile: boolean, signInRequired = false): Route {
  // Google sign-in is required (ADR 0003): until she signs in, every screen is the welcome screen.
  if (signInRequired) return { name: "welcome" };
  // A first visit opens on the welcome screen; its button starts onboarding (docs/v3-welcome-and-pricing-plan.md).
  if (r.name === "unknown") return hasProfile ? { name: "home" } : { name: "welcome" };
  if (!hasProfile && (r.name === "home" || r.name === "funding" || r.name === "plan")) return { name: "welcome" };
  if (hasProfile && (r.name === "onboarding" || r.name === "welcome")) return { name: "home" };
  return r;
}

/** Screens that are part of the first-run flow: full screen, no tab bar. */
export function isFlowRoute(r: Route): boolean {
  return r.name === "welcome" || r.name === "onboarding" || r.name === "plan";
}

// ---- navigation history, so Back can restore scroll and focus ----
export type Nav = { stack: string[]; pos: number };
export type NavDir = "push" | "back" | "forward" | "same";

export function nextNav(nav: Nav, hash: string): { nav: Nav; dir: NavDir } {
  const cur = nav.stack[nav.pos];
  if (cur === hash) return { nav, dir: "same" };
  if (nav.pos > 0 && nav.stack[nav.pos - 1] === hash) return { nav: { stack: nav.stack, pos: nav.pos - 1 }, dir: "back" };
  if (nav.stack[nav.pos + 1] === hash) return { nav: { stack: nav.stack, pos: nav.pos + 1 }, dir: "forward" };
  const stack = [...nav.stack.slice(0, nav.pos + 1), hash];
  return { nav: { stack, pos: stack.length - 1 }, dir: "push" };
}

export function previousRoute(nav: Nav): Route | null {
  const prev = nav.stack[nav.pos - 1];
  return prev === undefined ? null : parseHash(prev);
}

/** Which "Back to ..." label key applies for the screen she came from. */
export function backLabelKey(prev: Route | null, fallback: string): string {
  switch (prev?.name) {
    case "home":
      return "nav.back.home";
    case "funding":
      return "nav.back.funding";
    case "programs":
      return "nav.back.programs";
    case "village":
      return "nav.back.village";
    case "mentors":
      return "nav.back.mentors";
    case "pods":
      return "nav.back.pods";
    case "pricing":
      return "nav.back.pricing";
    case "faq":
      return "nav.back.faq";
    case "me":
      return "nav.back.me";
    case "learn":
      return "nav.back.learn";
    case "agents":
      return "nav.back.agents";
    default:
      return fallback;
  }
}

export function isTabRoute(r: Route): r is Extract<Route, { name: "home" | "funding" | "learn" | "agents" | "me" }> {
  return r.name === "home" || r.name === "funding" || r.name === "learn" || r.name === "agents" || r.name === "me";
}

/** Which tab is "current" for a route. Funding has no tab: "Funding" in the top bar marks it instead. */
export function tabFor(r: Route, prev: Route | null): "home" | "plans" | "learn" | "agents" | "me" | null {
  if (r.name === "home" || r.name === "learn" || r.name === "agents" || r.name === "me") return r.name;
  if (r.name === "pricing" || r.name === "faq") return "plans";
  if (r.name === "agent") return "agents";
  if (r.name === "guide") return "learn";
  if (r.name === "scorecard") return prev?.name === "me" ? "me" : "home";
  if (r.name === "plan") return prev?.name === "me" ? "me" : prev?.name === "scorecard" ? "home" : null;
  if (r.name === "listing") return prev?.name === "home" || prev?.name === "me" ? prev.name : null;
  return null;
}
