// What the router gives each view.
import type { Route } from "./router.ts";
import type { Store } from "./store.ts";

export type Ctx = {
  route: Route;
  /** True when she arrived with Back (or the browser's back). */
  isBack: boolean;
  /** The screen she came from, if it was inside this session. */
  prev: Route | null;
  store: Store;
  /** Sets document.title. */
  setTitle(text: string): void;
  /** Call once the <h1> exists: moves focus there (or to a requested heading such as Get help). */
  ready(h1: HTMLElement): void;
  /** Call after async content is in: restores scroll and the opener's focus on Back. */
  restore(): void;
  navigate(hash: string): void;
  /** Goes back in history when she came from inside the app, else follows the link. */
  goBack(fallbackHash: string): void;
  /** A heading id the previous click asked for, e.g. "me-help". Read once. */
  takeFocusTarget(): string | null;
};

export type ViewResult = { destroy?: () => void } | void;
export type View = (main: HTMLElement, ctx: Ctx) => ViewResult;
